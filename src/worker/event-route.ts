import type { EventHandler } from "@/application/handlers/event-handler";
import type { QueueName } from "@/infrastructure/messaging/bullmq/queues";

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Maps a Kafka domain event to a BullMQ job. Drives both the Kafka
 * subscription and the BullMQ workers. A single event name may have MULTIPLE
 * routes (fan-out: one event → several reactions).
 */
export interface EventRoute {
  /** Kafka topic / domain-event name to react to. */
  eventName: string;
  /** Target BullMQ queue (its worker runs `handler`). */
  queue: QueueName;
  /** The use case to run for jobs on this queue. */
  handler: EventHandler<any>;

  // --- optional scheduling behaviour ---------------------------------------

  /**
   * If set, the job is enqueued with this delay (ms) instead of immediately —
   * BullMQ holds it until the delay elapses. This is the cron-free scheduler.
   */
  delayMs?: (payload: any) => number;
  /**
   * If true, any pending job with the same id is removed before enqueueing, so
   * the new delay takes effect (re-scheduling). Uses a stable per-aggregate id.
   */
  replace?: boolean;
  /** Optional predicate to skip enqueueing for some payloads. */
  shouldEnqueue?: (payload: any) => boolean;
}
