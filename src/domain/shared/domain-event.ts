/**
 * Base shape for all domain events. Domain events are *facts that already
 * happened* ("UserRegistered"), named in the past tense. They are plain,
 * serializable data — they cross the process boundary (Kafka) so they must not
 * carry behavior or class instances.
 */
export interface DomainEvent<TPayload = unknown> {
  /** Stable event name, also used as / mapped to the Kafka topic. */
  readonly name: string;
  /** Identity of the aggregate that emitted the event. */
  readonly aggregateId: string;
  /** ISO timestamp of when the event was created. */
  readonly occurredAt: string;
  readonly payload: TPayload;
}

export function makeEvent<TPayload>(
  name: string,
  aggregateId: string,
  payload: TPayload,
): DomainEvent<TPayload> {
  return {
    name,
    aggregateId,
    occurredAt: new Date().toISOString(),
    payload,
  };
}
