/**
 * Contract for an event-driven use case. The worker resolves the right handler
 * for an incoming event and calls `handle` with the event payload. Each handler
 * is a class with its dependencies injected via the constructor.
 */
export interface EventHandler<TPayload> {
  handle(payload: TPayload): Promise<void>;
}
