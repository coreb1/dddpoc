import type { Consumer } from "kafkajs";
import type { DomainEvent } from "@/domain/shared/domain-event";
import { USER_REGISTERED } from "@/domain/user/user.events";
import { TICKET_ISSUED } from "@/domain/ticket/ticket.events";
import { EVENT_UPDATED, EVENT_PUBLISHED } from "@/domain/event/event.events";
import { getKafka, topicForEvent } from "@/infrastructure/messaging/kafka/kafka-client";
import { getQueue, QUEUE_NAMES, type QueueName } from "@/infrastructure/messaging/bullmq/queues";

/**
 * The BRIDGE. A Kafka consumer subscribes to the domain-event topics and, for
 * each message, enqueues a BullMQ job. Kafka = the event log / fan-out;
 * BullMQ = durable, retryable execution of the side effect.
 *
 * Mapping a Kafka event name to its target queue. Events with no side effect
 * (e.g. event.published is informational here) simply aren't mapped.
 */
const EVENT_TO_QUEUE: Record<string, QueueName | undefined> = {
  [USER_REGISTERED]: QUEUE_NAMES.userSync,
  [TICKET_ISSUED]: QUEUE_NAMES.pdfGenerate,
  [EVENT_UPDATED]: QUEUE_NAMES.eventRecompute,
  [EVENT_PUBLISHED]: undefined, // informational; nothing to do downstream
};

const SUBSCRIBED_TOPICS = Object.keys(EVENT_TO_QUEUE).map(topicForEvent);

export async function startKafkaConsumer(): Promise<Consumer> {
  const consumer = getKafka().consumer({ groupId: "dddpoc-worker" });
  await consumer.connect();

  for (const topic of SUBSCRIBED_TOPICS) {
    await consumer.subscribe({ topic, fromBeginning: false });
  }

  await consumer.run({
    eachMessage: async ({ topic, message }) => {
      if (!message.value) return;
      const event = JSON.parse(message.value.toString()) as DomainEvent;
      const queueName = EVENT_TO_QUEUE[event.name];
      if (!queueName) {
        console.log(`[bridge] ${event.name} has no downstream job — skipping`);
        return;
      }

      // Use the aggregateId as jobId for idempotency: re-delivering the same
      // Kafka message won't enqueue a duplicate job.
      await getQueue(queueName).add(event.name, event.payload, {
        jobId: `${event.name}:${event.aggregateId}`,
      });
      console.log(`[bridge] ${topic} -> queued '${queueName}' job for ${event.aggregateId}`);
    },
  });

  console.log(`[bridge] consuming topics: ${SUBSCRIBED_TOPICS.join(", ")}`);
  return consumer;
}
