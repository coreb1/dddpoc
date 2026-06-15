import type { EventBus } from "@/application/ports/event-bus";
import type { DomainEvent } from "@/domain/shared/domain-event";

/**
 * A test double for the EventBus port that records what was published, so tests
 * can assert "registering a user emits user.registered" WITHOUT a real Kafka.
 */
export class RecordingEventBus implements EventBus {
  readonly published: DomainEvent[] = [];

  async publish(events: DomainEvent[]): Promise<void> {
    this.published.push(...events);
  }

  /** Convenience: the names of all published events, in order. */
  names(): string[] {
    return this.published.map((e) => e.name);
  }
}
