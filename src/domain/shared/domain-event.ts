/**
 * Base class for all domain events. A domain event is a *fact that already
 * happened* ("UserRegistered"), named in the past tense. It carries plain,
 * serializable data — it crosses the process boundary (Kafka) as JSON.
 *
 * Concrete events extend this and pass their stable `name` + `aggregateId`.
 */
export abstract class DomainEvent<TPayload = unknown> {
  readonly occurredAt: string;

  protected constructor(
    public readonly name: string,
    public readonly aggregateId: string,
    public readonly payload: TPayload,
  ) {
    this.occurredAt = new Date().toISOString();
  }
}

/**
 * The wire shape of a domain event once it has been serialized to Kafka and
 * parsed back on the consumer side (a plain object, not a class instance).
 */
export interface DomainEventEnvelope<TPayload = unknown> {
  name: string;
  aggregateId: string;
  occurredAt: string;
  payload: TPayload;
}
