import { AggregateRoot } from "@/domain/shared/aggregate-root";
import { InvariantViolationError } from "@/domain/shared/errors";
import { IdGenerator } from "@/domain/shared/id";
import { EventPublished, EventUpdated } from "@/domain/event/event.events";

export type EventStatus = "draft" | "published" | "cancelled";

export interface EventProps {
  id: string;
  title: string;
  description: string;
  organizerId: string;
  status: EventStatus;
  startsAt: Date;
  endsAt: Date;
  capacity: number;
  createdAt: Date;
}

/**
 * Event aggregate root. Owns the lifecycle invariants of an event:
 * you can only publish a draft, you cannot publish in the past, you cannot
 * sell more tickets than capacity (enforced together with Ticket), etc.
 */
export class Event extends AggregateRoot<string> {
  private constructor(private props: EventProps) {
    super(props.id);
  }

  static create(input: {
    title: string;
    description: string;
    organizerId: string;
    startsAt: Date;
    endsAt: Date;
    capacity: number;
  }): Event {
    if (input.title.trim().length < 3) {
      throw new InvariantViolationError("Event title must be at least 3 characters");
    }
    if (input.capacity <= 0) {
      throw new InvariantViolationError("Event capacity must be positive");
    }
    if (input.endsAt.getTime() <= input.startsAt.getTime()) {
      throw new InvariantViolationError("Event endsAt must be after startsAt");
    }
    return new Event({
      id: IdGenerator.generate(),
      title: input.title.trim(),
      description: input.description.trim(),
      organizerId: input.organizerId,
      status: "draft",
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      capacity: input.capacity,
      createdAt: new Date(),
    });
  }

  static rehydrate(props: EventProps): Event {
    return new Event(props);
  }

  // --- behavior ------------------------------------------------------------

  isPublished(): boolean {
    return this.props.status === "published";
  }

  isCancelled(): boolean {
    return this.props.status === "cancelled";
  }

  /** Tickets may only be issued for a published, future, non-cancelled event. */
  canSellTickets(): boolean {
    return this.isPublished() && this.props.startsAt.getTime() > Date.now();
  }

  publish(): void {
    if (this.props.status !== "draft") {
      throw new InvariantViolationError(
        `Only a draft event can be published (current: ${this.props.status})`,
      );
    }
    if (this.props.startsAt.getTime() <= Date.now()) {
      throw new InvariantViolationError("Cannot publish an event that starts in the past");
    }
    this.props.status = "published";
    this.recordEvent(
      new EventPublished({
        eventId: this.id,
        title: this.props.title,
        startsAt: this.props.startsAt.toISOString(),
        endsAt: this.props.endsAt.toISOString(),
      }),
    );
  }

  cancel(): void {
    if (this.props.status === "cancelled") {
      throw new InvariantViolationError("Event is already cancelled");
    }
    this.props.status = "cancelled";
  }

  /** Patch mutable fields; records an `event.updated` event listing changes. */
  applyUpdate(patch: {
    title?: string;
    description?: string;
    startsAt?: Date;
    endsAt?: Date;
    capacity?: number;
  }): void {
    const changed: string[] = [];

    // Validate the schedule window up front against the *prospective* values,
    // so a startsAt/endsAt patch can never leave the event inverted.
    const nextStartsAt = patch.startsAt ?? this.props.startsAt;
    const nextEndsAt = patch.endsAt ?? this.props.endsAt;
    if (nextEndsAt.getTime() <= nextStartsAt.getTime()) {
      throw new InvariantViolationError("Event endsAt must be after startsAt");
    }

    if (patch.title !== undefined && patch.title.trim() !== this.props.title) {
      if (patch.title.trim().length < 3) {
        throw new InvariantViolationError("Event title must be at least 3 characters");
      }
      this.props.title = patch.title.trim();
      changed.push("title");
    }
    if (patch.description !== undefined && patch.description.trim() !== this.props.description) {
      this.props.description = patch.description.trim();
      changed.push("description");
    }
    if (patch.startsAt !== undefined && patch.startsAt.getTime() !== this.props.startsAt.getTime()) {
      this.props.startsAt = patch.startsAt;
      changed.push("startsAt");
    }
    if (patch.endsAt !== undefined && patch.endsAt.getTime() !== this.props.endsAt.getTime()) {
      this.props.endsAt = patch.endsAt;
      changed.push("endsAt");
    }
    if (patch.capacity !== undefined && patch.capacity !== this.props.capacity) {
      if (patch.capacity <= 0) {
        throw new InvariantViolationError("Event capacity must be positive");
      }
      this.props.capacity = patch.capacity;
      changed.push("capacity");
    }

    if (changed.length > 0) {
      // Include the current endsAt so a consumer can (re)schedule the
      // end-of-event action without an extra lookup.
      this.recordEvent(
        new EventUpdated({
          eventId: this.id,
          changedFields: changed,
          endsAt: this.props.endsAt.toISOString(),
        }),
      );
    }
  }

  // --- accessors -----------------------------------------------------------

  get title(): string {
    return this.props.title;
  }
  get description(): string {
    return this.props.description;
  }
  get organizerId(): string {
    return this.props.organizerId;
  }
  get status(): EventStatus {
    return this.props.status;
  }
  get startsAt(): Date {
    return this.props.startsAt;
  }
  get endsAt(): Date {
    return this.props.endsAt;
  }
  get capacity(): number {
    return this.props.capacity;
  }
  get createdAt(): Date {
    return this.props.createdAt;
  }
}
