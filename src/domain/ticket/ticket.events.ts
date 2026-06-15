import { makeEvent, type DomainEvent } from "@/domain/shared/domain-event";

export const TICKET_ISSUED = "ticket.issued";

export interface TicketIssuedPayload {
  ticketId: string;
  eventId: string;
  ownerId: string;
}

export type TicketIssued = DomainEvent<TicketIssuedPayload>;

export function ticketIssued(p: TicketIssuedPayload): TicketIssued {
  return makeEvent(TICKET_ISSUED, p.ticketId, p);
}
