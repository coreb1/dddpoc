import type { Consumer } from "kafkajs";
import type { DomainEventEnvelope } from "@/domain/shared/domain-event";
import { KafkaConnection, Topics } from "@/infrastructure/messaging/kafka/kafka-client";
import { QueueRegistry } from "@/infrastructure/messaging/bullmq/queues";
import type { EventRoute } from "@/worker/event-route";

/**
 * The BRIDGE. A Kafka consumer subscribes to the routed domain-event topics
 * and, for each message, enqueues one BullMQ job per matching route. Kafka =
 * the event log / fan-out; BullMQ = durable, retryable execution — and, via
 * delayed jobs, a cron-free scheduler.
 *
 * A single event can have several routes (e.g. `event.updated` triggers both a
 * recompute AND a re-schedule of the end-of-event action).
 */
export class KafkaToBullmqBridge {
  private consumer: Consumer | null = null;
  private readonly routesByEvent = new Map<string, EventRoute[]>();
  private readonly topics: string[];

  constructor(routes: EventRoute[]) {
    for (const route of routes) {
      const list = this.routesByEvent.get(route.eventName) ?? [];
      list.push(route);
      this.routesByEvent.set(route.eventName, list);
    }
    this.topics = [...this.routesByEvent.keys()].map((name) => Topics.forEvent(name));
  }

  async start(): Promise<void> {
    await this.provisionTopics();

    const consumer = KafkaConnection.getClient().consumer({ groupId: "dddpoc-worker" });
    await consumer.connect();

    for (const topic of this.topics) {
      // fromBeginning: true so the worker processes messages already in the
      // topic (produced before it joined) — friendlier for a demo. Only applies
      // until the group has committed offsets; afterwards it resumes from there.
      await consumer.subscribe({ topic, fromBeginning: true });
    }

    await consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        if (!message.value) return;
        const event = JSON.parse(message.value.toString()) as DomainEventEnvelope;
        const routes = this.routesByEvent.get(event.name) ?? [];

        for (const route of routes) {
          if (route.shouldEnqueue && !route.shouldEnqueue(event.payload)) continue;
          await this.enqueue(route, event, topic, partition, message.offset);
        }
      },
    });

    this.consumer = consumer;
    console.log(`[bridge] consuming topics: ${this.topics.join(", ")}`);
  }

  private async enqueue(
    route: EventRoute,
    event: DomainEventEnvelope,
    topic: string,
    partition: number,
    offset: string,
  ): Promise<void> {
    const queue = QueueRegistry.get(route.queue);

    // Two id strategies:
    //  - replace (scheduled) routes use a STABLE per-aggregate id so a later
    //    event (e.g. endsAt changed) can find and replace the pending job.
    //  - immediate routes use a per-MESSAGE id (topic-partition-offset) so only
    //    a true Kafka redelivery is deduped, not legitimately repeated events.
    const jobId = route.replace
      ? `${route.queue}__${event.aggregateId}`
      : `${topic}-${partition}-${offset}`;

    const delay = route.delayMs ? Math.max(0, route.delayMs(event.payload)) : undefined;

    try {
      if (route.replace) {
        // Drop any pending (delayed) job so the new delay takes effect.
        await QueueRegistry.get(route.queue).remove(jobId).catch(() => undefined);
      }
      await queue.add(event.name, event.payload, { jobId, delay });

      const when = delay ? `in ${Math.round(delay / 1000)}s` : "now";
      console.log(`[bridge] ${topic} -> '${route.queue}' job for ${event.aggregateId} (${when})`);
    } catch (err) {
      // Surface the real cause (kafkajs logLevel is NOTHING). Rethrow so the
      // offset is not committed and Kafka redelivers.
      console.error(`[bridge] enqueue FAILED for ${event.name} @ offset ${offset}:`, err);
      throw err;
    }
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
        topics: this.topics.map((topic) => ({ topic, numPartitions: 1, replicationFactor: 1 })),
      });
      console.log(
        `[bridge] topics ready (${created ? "created" : "already existed"}): ${this.topics.join(", ")}`,
      );
    } finally {
      await admin.disconnect();
    }
  }
}
