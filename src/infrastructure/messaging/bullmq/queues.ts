import { Queue, type JobsOptions } from "bullmq";
import { RedisConnection } from "@/infrastructure/messaging/bullmq/connection";

/**
 * One BullMQ queue per side-effect. This is the "job broker" half of the
 * bridge: Kafka carries the *event*, BullMQ owns *durable execution* of the
 * resulting work — persistence in Redis, retries with backoff, dead jobs.
 */
export enum QueueName {
  UserSync = "user-sync",
  EventRecompute = "event-recompute",
  PdfGenerate = "pdf-generate",
  /** Delayed jobs that fire at an event's endsAt (event-driven scheduling). */
  EventEnded = "event-ended",
}

/** Builds and caches a Queue per name, applying the shared retry policy. */
export class QueueRegistry {
  /** Default retry policy applied to every enqueued job. */
  static readonly DEFAULT_JOB_OPTS: JobsOptions = {
    attempts: 5,
    backoff: { type: "exponential", delay: 1_000 }, // 1s, 2s, 4s, 8s, ...
    removeOnComplete: 1_000,
    removeOnFail: 5_000,
  };

  private static readonly queues = new Map<QueueName, Queue>();

  static get(name: QueueName): Queue {
    let queue = QueueRegistry.queues.get(name);
    if (!queue) {
      queue = new Queue(name, {
        connection: RedisConnection.getClient(),
        defaultJobOptions: QueueRegistry.DEFAULT_JOB_OPTS,
      });
      QueueRegistry.queues.set(name, queue);
    }
    return queue;
  }
}
