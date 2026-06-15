import { Worker, type Job } from "bullmq";
import { RedisConnection } from "@/infrastructure/messaging/bullmq/connection";
import type { EventRoute } from "@/worker/worker-container";

/**
 * Owns the BullMQ Workers — one per routed queue. BullMQ gives us, for free:
 * durable jobs (Redis), automatic retries with exponential backoff (configured
 * on enqueue), and a failed-jobs set acting as a dead-letter queue.
 */
export class WorkerPool {
  private readonly workers: Worker[] = [];

  constructor(private readonly routes: EventRoute[]) {}

  start(): void {
    const connection = RedisConnection.getClient();

    for (const route of this.routes) {
      const worker = new Worker(
        route.queue,
        async (job: Job) => route.handler.handle(job.data),
        { connection, concurrency: 5 },
      );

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
