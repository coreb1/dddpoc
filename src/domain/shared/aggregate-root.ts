import type { DomainEvent } from "@/domain/shared/domain-event";

/**
 * Base class for aggregate roots. An aggregate records the domain events it
 * produces; the application service later *pulls* them and hands them to the
 * event bus after the write transaction commits. This keeps publishing out of
 * the domain (the domain stays pure) while letting entities express intent.
 */
export abstract class AggregateRoot<TId = string> {
  protected constructor(public readonly id: TId) {}

  private _events: DomainEvent[] = [];

  protected recordEvent(event: DomainEvent): void {
    this._events.push(event);
  }

  /** Returns and clears the buffered events. Called by application services. */
  pullEvents(): DomainEvent[] {
    const events = this._events;
    this._events = [];
    return events;
  }
}
