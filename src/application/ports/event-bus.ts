import type { DomainEvent } from "@/domain/shared/domain-event";

/**
 * PORT for publishing domain events to the outside world. The application
 * layer depends only on this interface; the Kafka implementation lives in
 * infrastructure. Swap it for an in-memory bus in tests with zero service
 * changes.
 */
export interface EventBus {
  publish(events: DomainEvent[]): Promise<void>;
}
