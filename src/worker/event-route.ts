import type { EventHandler } from "@/application/handlers/event-handler";
import type { QueueName } from "@/infrastructure/messaging/bullmq/queues";

/**
 * One mapping: which domain event flows to which queue, and which handler runs
 * the resulting job. Drives both the Kafka subscription and the BullMQ workers.
 */
export interface EventRoute {
  eventName: string;
  queue: QueueName;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  handler: EventHandler<any>;
}
