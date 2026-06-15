import { makeEvent, type DomainEvent } from "@/domain/shared/domain-event";

export const EVENT_PUBLISHED = "event.published";
export const EVENT_UPDATED = "event.updated";

export interface EventPublishedPayload {
  eventId: string;
  title: string;
  startsAt: string;
}

export interface EventUpdatedPayload {
  eventId: string;
  /** Field names that changed — the backend consumer recomputes derived data. */
  changedFields: string[];
}

export type EventPublished = DomainEvent<EventPublishedPayload>;
export type EventUpdated = DomainEvent<EventUpdatedPayload>;

export function eventPublished(p: EventPublishedPayload): EventPublished {
  return makeEvent(EVENT_PUBLISHED, p.eventId, p);
}

export function eventUpdated(p: EventUpdatedPayload): EventUpdated {
  return makeEvent(EVENT_UPDATED, p.eventId, p);
}
