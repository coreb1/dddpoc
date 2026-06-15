import type { PdfGenerator } from "@/application/ports/pdf-generator";
import type { TicketIssuedPayload } from "@/domain/ticket/ticket.events";

/**
 * Use-case triggered by `ticket.issued`: generate the ticket PDF. Runs as a
 * BullMQ job, so a transient PDF-service failure is retried with backoff.
 */
export function makeOnTicketIssued(deps: { pdf: PdfGenerator }) {
  return async function onTicketIssued(payload: TicketIssuedPayload): Promise<void> {
    const { location } = await deps.pdf.generateTicketPdf({
      ticketId: payload.ticketId,
      eventId: payload.eventId,
      ownerId: payload.ownerId,
    });
    console.log(`[handler] generated PDF for ticket ${payload.ticketId} -> ${location}`);
  };
}
