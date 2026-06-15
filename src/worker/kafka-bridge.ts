import type { Consumer } from "kafkajs";
import type { DomainEventEnvelope } from "@/domain/shared/domain-event";
import { KafkaConnection, Topics } from "@/infrastructure/messaging/kafka/kafka-client";
import { QueueRegistry, type QueueName } from "@/infrastructure/messaging/bullmq/queues";
import type { EventRoute } from "@/worker/worker-container";

/**
 * The BRIDGE. A Kafka consumer subscribes to the routed domain-event topics
 * and, for each message, enqueues a BullMQ job. Kafka = the event log /
 * fan-out; BullMQ = durable, retryable execution of the side effect.
 */
export class KafkaToBullmqBridge {
  private consumer: Consumer | null = null;
  private readonly queueByEvent: Map<string, QueueName>;

  constructor(private readonly routes: EventRoute[]) {
    this.queueByEvent = new Map(routes.map((r) => [r.eventName, r.queue]));
  }

  async start(): Promise<void> {
    const consumer = KafkaConnection.getClient().consumer({ groupId: "dddpoc-worker" });
    await consumer.connect();

    for (const route of this.routes) {
      await consumer.subscribe({ topic: Topics.forEvent(route.eventName), fromBeginning: false });
    }

    await consumer.run({
      eachMessage: async ({ topic, message }) => {
        if (!message.value) return;
        const event = JSON.parse(message.value.toString()) as DomainEventEnvelope;
        const queue = this.queueByEvent.get(event.name);
        if (!queue) return;

        // jobId = aggregateId makes re-delivery idempotent: the same Kafka
        // message won't enqueue a duplicate job.
        await QueueRegistry.get(queue).add(event.name, event.payload, {
          jobId: `${event.name}:${event.aggregateId}`,
        });
        console.log(`[bridge] ${topic} -> queued '${queue}' job for ${event.aggregateId}`);
      },
    });

    this.consumer = consumer;
    const topics = this.routes.map((r) => Topics.forEvent(r.eventName)).join(", ");
    console.log(`[bridge] consuming topics: ${topics}`);
  }

  async stop(): Promise<void> {
    await this.consumer?.disconnect().catch(() => undefined);
  }
}
