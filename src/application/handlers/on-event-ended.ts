import type { EventHandler } from "@/application/handlers/event-handler";
import type { EventRepository } from "@/domain/event/event.repository";
import type { EventPublishedPayload } from "@/domain/event/event.events";

/**
 * Use-case that runs when an event's `endsAt` is reached. It is triggered by a
 * *delayed* BullMQ job (scheduled when the event was published / rescheduled
 * when endsAt changed) — NOT by a cron. That's the whole point: the action is
 * scheduled the moment we learn the time, and fires itself later.
 *
 * It reloads the aggregate and only acts if the event is still live — a
 * cancelled event that already ended is a no-op (the delayed job may still fire
 * because we don't proactively cancel it; verifying current state is cheaper).
 */
export class HandleEventEnded implements EventHandler<EventPublishedPayload> {
  constructor(private readonly events: EventRepository) {}

  async handle(payload: EventPublishedPayload): Promise<void> {
    const event = await this.events.findById(payload.eventId);
    if (!event) {
      console.warn(`[handler] event ${payload.eventId} no longer exists — skipping end actions`);
      return;
    }
    if (event.isCancelled()) {
      console.log(`[handler] event ${event.id} was cancelled — skipping end actions`);
      return;
    }
    // Real post-event work would go here: close check-in, settle payouts,
    // email attendees for feedback, archive the event, etc.
    console.log(`[handler] event "${event.title}" (${event.id}) has ENDED — running post-event actions`);
  }
}
