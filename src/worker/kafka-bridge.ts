import type { Consumer } from "kafkajs";
import type { DomainEventEnvelope } from "@/domain/shared/domain-event";
import { KafkaConnection, Topics } from "@/infrastructure/messaging/kafka/kafka-client";
import { QueueRegistry, type QueueName } from "@/infrastructure/messaging/bullmq/queues";
import type { EventRoute } from "@/worker/event-route";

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
    await this.provisionTopics();

    const consumer = KafkaConnection.getClient().consumer({ groupId: "dddpoc-worker" });
    await consumer.connect();

    for (const route of this.routes) {
      // fromBeginning: true so the worker processes messages already in the
      // topic (produced before it joined) — friendlier for a demo, and safe
      // because the bridge dedupes by jobId. Note: this only applies until the
      // group has committed offsets; afterwards it resumes from the commit.
      await consumer.subscribe({ topic: Topics.forEvent(route.eventName), fromBeginning: true });
    }

    await consumer.run({
      eachMessage: async ({ topic, message }) => {
        if (!message.value) return;
        const event = JSON.parse(message.value.toString()) as DomainEventEnvelope;
        const queue = this.queueByEvent.get(event.name);
        if (!queue) return;

        try {
          // jobId makes re-delivery idempotent: the same Kafka message won't
          // enqueue a duplicate job. Note: BullMQ custom ids cannot contain ':'.
          await QueueRegistry.get(queue).add(event.name, event.payload, {
            jobId: `${event.name}__${event.aggregateId}`,
          });
          console.log(`[bridge] ${topic} -> queued '${queue}' job for ${event.aggregateId}`);
        } catch (err) {
          // Surface the real cause (kafkajs logLevel is NOTHING and would hide
          // it). Rethrow so the offset is not committed and Kafka redelivers.
          console.error(`[bridge] enqueue FAILED for ${event.name} @ offset ${message.offset}:`, err);
          throw err;
        }
      },
    });

    this.consumer = consumer;
    const topics = this.routes.map((r) => Topics.forEvent(r.eventName)).join(", ");
    console.log(`[bridge] consuming topics: ${topics}`);
  }

  async stop(): Promise<void> {
    await this.consumer?.disconnect().catch(() => undefined);
  }

  /**
   * Create the topics we consume up front. Idempotent — `createTopics` is a
   * no-op for topics that already exist. Relying on broker auto-creation is
   * racy for consumers, which can see UNKNOWN_TOPIC_OR_PARTITION before the
   * broker lazily creates the topic on first metadata fetch.
   */
  private async provisionTopics(): Promise<void> {
    const admin = KafkaConnection.getClient().admin();
    await admin.connect();
    try {
      const created = await admin.createTopics({
        topics: this.routes.map((route) => ({
          topic: Topics.forEvent(route.eventName),
          numPartitions: 1,
          replicationFactor: 1,
        })),
      });
      const names = this.routes.map((r) => Topics.forEvent(r.eventName)).join(", ");
      console.log(`[bridge] topics ready (${created ? "created" : "already existed"}): ${names}`);
    } finally {
      await admin.disconnect();
    }
  }
}
