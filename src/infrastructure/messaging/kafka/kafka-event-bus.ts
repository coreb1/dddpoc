import type { Producer } from "kafkajs";
import type { EventBus } from "@/application/ports/event-bus";
import type { DomainEvent } from "@/domain/shared/domain-event";
import { KafkaConnection, Topics } from "@/infrastructure/messaging/kafka/kafka-client";

/**
 * Kafka implementation of the EventBus port. Domain events are serialized to
 * JSON and produced to a topic named after the event. The producer connects
 * lazily on first publish and is reused.
 *
 * Keyed by aggregateId so all events for one aggregate land on the same
 * partition (per-aggregate ordering).
 */
export class KafkaEventBus implements EventBus {
  private producer: Producer | null = null;
  private connecting: Promise<void> | null = null;

  private async ensureConnected(): Promise<Producer> {
    if (this.producer) return this.producer;
    if (!this.connecting) {
      const producer = KafkaConnection.getClient().producer();
      this.connecting = producer.connect().then(() => {
        this.producer = producer;
      });
    }
    await this.connecting;
    return this.producer!;
  }

  async publish(events: DomainEvent[]): Promise<void> {
    if (events.length === 0) return;
    const producer = await this.ensureConnected();

    for (const event of events) {
      await producer.send({
        topic: Topics.forEvent(event.name),
        messages: [{ key: event.aggregateId, value: JSON.stringify(event) }],
      });
      console.log(`[kafka] produced ${event.name} (aggregate=${event.aggregateId})`);
    }
  }

  async disconnect(): Promise<void> {
    await this.producer?.disconnect();
    this.producer = null;
    this.connecting = null;
  }
}
