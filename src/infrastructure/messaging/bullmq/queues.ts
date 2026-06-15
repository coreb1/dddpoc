import { Queue, type JobsOptions } from "bullmq";
import { getRedis } from "@/infrastructure/messaging/bullmq/connection";

/**
 * One BullMQ queue per side-effect. This is the "job broker" half of the
 * bridge: Kafka carries the *event*, BullMQ owns *durable execution* of the
 * resulting work — persistence in Redis, retries with backoff, dead jobs.
 */
export const QUEUE_NAMES = {
  userSync: "user-sync",
  eventRecompute: "event-recompute",
  pdfGenerate: "pdf-generate",
} as const;

export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];

/** Default retry policy applied to every enqueued job. */
export const DEFAULT_JOB_OPTS: JobsOptions = {
  attempts: 5,
  backoff: { type: "exponential", delay: 1_000 }, // 1s, 2s, 4s, 8s, ...
  removeOnComplete: 1_000,
  removeOnFail: 5_000,
};

const queues = new Map<QueueName, Queue>();

export function getQueue(name: QueueName): Queue {
  let q = queues.get(name);
  if (!q) {
    q = new Queue(name, { connection: getRedis(), defaultJobOptions: DEFAULT_JOB_OPTS });
    queues.set(name, q);
  }
  return q;
}
