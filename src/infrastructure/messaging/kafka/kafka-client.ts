import { Kafka, logLevel } from "kafkajs";
import { config } from "@/config";

/** Lazily-created shared Kafka client. */
let _kafka: Kafka | null = null;

export function getKafka(): Kafka {
  if (!_kafka) {
    _kafka = new Kafka({
      clientId: config.kafka.clientId,
      brokers: config.kafka.brokers,
      logLevel: logLevel.NOTHING,
      retry: { retries: 5 },
    });
  }
  return _kafka;
}

/**
 * One topic per event name. Topic auto-creation is enabled in docker-compose,
 * so we don't pre-provision them for the demo.
 */
export function topicForEvent(eventName: string): string {
  return eventName; // e.g. "user.registered", "event.published", "ticket.issued"
}
