import { DomainEvent } from "@/domain/shared/domain-event";

export interface TicketIssuedPayload {
  ticketId: string;
  eventId: string;
  ownerId: string;
}

/** Emitted when a ticket is issued; downstream triggers PDF generation. */
export class TicketIssued extends DomainEvent<TicketIssuedPayload> {
  static readonly NAME = "ticket.issued";

  constructor(payload: TicketIssuedPayload) {
    super(TicketIssued.NAME, payload.ticketId, payload);
  }
}
