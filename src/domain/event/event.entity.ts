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
    capacity: number;
  }): Event {
    if (input.title.trim().length < 3) {
      throw new InvariantViolationError("Event title must be at least 3 characters");
    }
    if (input.capacity <= 0) {
      throw new InvariantViolationError("Event capacity must be positive");
    }
    return new Event({
      id: IdGenerator.generate(),
      title: input.title.trim(),
      description: input.description.trim(),
      organizerId: input.organizerId,
      status: "draft",
      startsAt: input.startsAt,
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
    this.record(
      new EventPublished({
        eventId: this.id,
        title: this.props.title,
        startsAt: this.props.startsAt.toISOString(),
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
    capacity?: number;
  }): void {
    const changed: string[] = [];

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
    if (patch.capacity !== undefined && patch.capacity !== this.props.capacity) {
      if (patch.capacity <= 0) {
        throw new InvariantViolationError("Event capacity must be positive");
      }
      this.props.capacity = patch.capacity;
      changed.push("capacity");
    }

    if (changed.length > 0) {
      this.record(new EventUpdated({ eventId: this.id, changedFields: changed }));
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
  get capacity(): number {
    return this.props.capacity;
  }
  get createdAt(): Date {
    return this.props.createdAt;
  }
}
