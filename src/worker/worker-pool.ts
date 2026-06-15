import { Worker, type Job } from "bullmq";
import { RedisConnection } from "@/infrastructure/messaging/bullmq/connection";
import type { EventHandler } from "@/application/handlers/event-handler";
import type { QueueName } from "@/infrastructure/messaging/bullmq/queues";
import type { EventRoute } from "@/worker/event-route";

/**
 * Owns the BullMQ Workers — one per distinct queue (several routes may share a
 * queue, e.g. `event.published` and `event.updated` both feed `event-ended`).
 * BullMQ gives us, for free: durable jobs (Redis), retries with exponential
 * backoff, delayed-job promotion (the scheduler), and a failed-jobs set (DLQ).
 */
export class WorkerPool {
  private readonly workers: Worker[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private readonly handlerByQueue = new Map<QueueName, EventHandler<any>>();

  constructor(routes: EventRoute[]) {
    for (const route of routes) {
      if (!this.handlerByQueue.has(route.queue)) {
        this.handlerByQueue.set(route.queue, route.handler);
      }
    }
  }

  start(): void {
    const connection = RedisConnection.getClient();

    for (const [queue, handler] of this.handlerByQueue) {
      const worker = new Worker(queue, async (job: Job) => handler.handle(job.data), {
        connection,
        concurrency: 5,
      });

      worker.on("completed", (job) =>
        console.log(`[bullmq:${worker.name}] job ${job.id} completed`),
      );
      worker.on("failed", (job, err) => {
        const attempts = job?.attemptsMade ?? 0;
        const max = job?.opts.attempts ?? 0;
        const exhausted = attempts >= max;
        console.warn(
          `[bullmq:${worker.name}] job ${job?.id} failed (attempt ${attempts}/${max})` +
            `${exhausted ? " — moved to dead-letter (failed set)" : " — will retry with backoff"}: ${err.message}`,
        );
      });

      this.workers.push(worker);
    }
  }

  async stop(): Promise<void> {
    await Promise.all(this.workers.map((w) => w.close().catch(() => undefined)));
  }
}
