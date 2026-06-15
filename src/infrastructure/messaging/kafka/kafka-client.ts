import { Kafka, logLevel } from "kafkajs";
import { config } from "@/config";

/** Lazily-created, shared Kafka client. */
export class KafkaConnection {
  private static instance: Kafka | null = null;

  static getClient(): Kafka {
    if (!KafkaConnection.instance) {
      KafkaConnection.instance = new Kafka({
        clientId: config.kafka.clientId,
        brokers: config.kafka.brokers,
        logLevel: logLevel.NOTHING,
        retry: { retries: 5 },
      });
    }
    return KafkaConnection.instance;
  }
}

/**
 * Resolves a domain-event name to its Kafka topic. One topic per event name;
 * topic auto-creation is enabled in docker-compose so we don't pre-provision.
 */
export class Topics {
  static forEvent(eventName: string): string {
    return eventName; // e.g. "user.registered", "event.published", "ticket.issued"
  }
}
