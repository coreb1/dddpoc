import { Worker, type Job } from "bullmq";
import { makeOnUserRegistered } from "@/application/handlers/on-user-registered";
import { makeOnTicketIssued } from "@/application/handlers/on-ticket-issued";
import { makeOnEventUpdated } from "@/application/handlers/on-event-updated";
import { createRepositories } from "@/infrastructure/persistence/factory";
import { HttpUserApi } from "@/infrastructure/external/http-user-api";
import { FilePdfGenerator } from "@/infrastructure/external/file-pdf-generator";
import { getRedis } from "@/infrastructure/messaging/bullmq/connection";
import { QUEUE_NAMES } from "@/infrastructure/messaging/bullmq/queues";

/**
 * Worker-side composition root. Wires concrete adapters into the application
 * handlers, then exposes a BullMQ Worker per queue. BullMQ gives us, for free:
 * durable jobs (Redis), automatic retries with exponential backoff (configured
 * on enqueue), and a failed-jobs set acting as a dead-letter queue.
 */
export function startWorkers(): Worker[] {
  const repos = createRepositories();
  const connection = getRedis();

  const onUserRegistered = makeOnUserRegistered({ externalApi: new HttpUserApi() });
  const onTicketIssued = makeOnTicketIssued({ pdf: new FilePdfGenerator() });
  const onEventUpdated = makeOnEventUpdated({ events: repos.events });

  const workers: Worker[] = [
    new Worker(QUEUE_NAMES.userSync, async (job: Job) => onUserRegistered(job.data), {
      connection,
      concurrency: 5,
    }),
    new Worker(QUEUE_NAMES.pdfGenerate, async (job: Job) => onTicketIssued(job.data), {
      connection,
      concurrency: 5,
    }),
    new Worker(QUEUE_NAMES.eventRecompute, async (job: Job) => onEventUpdated(job.data), {
      connection,
      concurrency: 5,
    }),
  ];

  for (const w of workers) {
    w.on("completed", (job) => console.log(`[bullmq:${w.name}] job ${job.id} completed`));
    w.on("failed", (job, err) => {
      const attempts = job?.attemptsMade ?? 0;
      const max = job?.opts.attempts ?? 0;
      const exhausted = attempts >= max;
      console.warn(
        `[bullmq:${w.name}] job ${job?.id} failed (attempt ${attempts}/${max})` +
          `${exhausted ? " — moved to dead-letter (failed set)" : " — will retry with backoff"}: ${err.message}`,
      );
    });
  }

  return workers;
}
