import { DomainEvent } from "@/domain/shared/domain-event";

export interface EventPublishedPayload {
  eventId: string;
  title: string;
  startsAt: string;
  /** When the event ends — used to schedule the end-of-event action. */
  endsAt: string;
}

export interface EventUpdatedPayload {
  eventId: string;
  /** Field names that changed — the backend consumer recomputes derived data. */
  changedFields: string[];
  /** Current endsAt after the update — lets a consumer reschedule. */
  endsAt: string;
}

export class EventPublished extends DomainEvent<EventPublishedPayload> {
  static readonly NAME = "event.published";

  constructor(payload: EventPublishedPayload) {
    super(EventPublished.NAME, payload.eventId, payload);
  }
}

export class EventUpdated extends DomainEvent<EventUpdatedPayload> {
  static readonly NAME = "event.updated";

  constructor(payload: EventUpdatedPayload) {
    super(EventUpdated.NAME, payload.eventId, payload);
  }
}
