import type { EventHandler } from "@/application/handlers/event-handler";
import type { EventRepository } from "@/domain/event/event.repository";
import type { EventUpdatedPayload } from "@/domain/event/event.events";

/**
 * Use-case triggered by `event.updated`: the backend recomputes derived data
 * after an organizer edits an event (e.g. re-index for search, refresh a cache,
 * recompute a denormalized field). Here we simulate that work by re-loading the
 * aggregate and logging which fields changed — the point is the *round trip*:
 *   API write -> Kafka -> worker -> backend recompute.
 */
export class RecomputeOnEventUpdated implements EventHandler<EventUpdatedPayload> {
  constructor(private readonly events: EventRepository) {}

  async handle(payload: EventUpdatedPayload): Promise<void> {
    const event = await this.events.findById(payload.eventId);
    if (!event) {
      console.warn(`[handler] event ${payload.eventId} vanished before recompute`);
      return;
    }
    console.log(
      `[handler] recomputed derived data for event ${payload.eventId} ` +
        `(changed: ${payload.changedFields.join(", ")})`,
    );
  }
}
