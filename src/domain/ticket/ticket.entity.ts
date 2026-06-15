import { AggregateRoot } from "@/domain/shared/aggregate-root";
import { InvariantViolationError } from "@/domain/shared/errors";
import { IdGenerator } from "@/domain/shared/id";
import { TicketIssued } from "@/domain/ticket/ticket.events";

export type TicketStatus = "issued" | "used" | "refunded";

export interface TicketProps {
  id: string;
  eventId: string;
  ownerId: string;
  status: TicketStatus;
  /** Price in minor units (cents) — money is never a float. */
  priceCents: number;
  /** After this instant the ticket can no longer be used (the event start). */
  validUntil: Date;
  createdAt: Date;
}

/**
 * Ticket aggregate root. A ticket is "valid" only while it is still issued
 * (not used, not refunded) and the event has not yet started. Issuing a ticket
 * records a `ticket.issued` event, which downstream triggers PDF generation.
 */
export class Ticket extends AggregateRoot<string> {
  private constructor(private props: TicketProps) {
    super(props.id);
  }

  static issue(input: {
    eventId: string;
    ownerId: string;
    priceCents: number;
    validUntil: Date;
  }): Ticket {
    if (input.priceCents < 0) {
      throw new InvariantViolationError("Ticket price cannot be negative");
    }
    const ticket = new Ticket({
      id: IdGenerator.generate(),
      eventId: input.eventId,
      ownerId: input.ownerId,
      status: "issued",
      priceCents: input.priceCents,
      validUntil: input.validUntil,
      createdAt: new Date(),
    });
    ticket.recordEvent(
      new TicketIssued({
        ticketId: ticket.id,
        eventId: ticket.props.eventId,
        ownerId: ticket.props.ownerId,
      }),
    );
    return ticket;
  }

  static rehydrate(props: TicketProps): Ticket {
    return new Ticket(props);
  }

  // --- behavior ------------------------------------------------------------

  isValid(): boolean {
    return this.props.status === "issued" && this.props.validUntil.getTime() > Date.now();
  }

  /** Check in at the door. Only a currently-valid ticket can be used. */
  use(): void {
    if (!this.isValid()) {
      throw new InvariantViolationError("Ticket is not valid and cannot be used");
    }
    this.props.status = "used";
  }

  refund(): void {
    if (this.props.status === "used") {
      throw new InvariantViolationError("A used ticket cannot be refunded");
    }
    if (this.props.status === "refunded") {
      throw new InvariantViolationError("Ticket is already refunded");
    }
    this.props.status = "refunded";
  }

  // --- accessors -----------------------------------------------------------

  get eventId(): string {
    return this.props.eventId;
  }
  get ownerId(): string {
    return this.props.ownerId;
  }
  get status(): TicketStatus {
    return this.props.status;
  }
  get priceCents(): number {
    return this.props.priceCents;
  }
  get validUntil(): Date {
    return this.props.validUntil;
  }
  get createdAt(): Date {
    return this.props.createdAt;
  }
}
