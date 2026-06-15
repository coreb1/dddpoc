import type { EventHandler } from "@/application/handlers/event-handler";
import type { PdfGenerator } from "@/application/ports/pdf-generator";
import type { TicketIssuedPayload } from "@/domain/ticket/ticket.events";

/**
 * Use-case triggered by `ticket.issued`: generate the ticket PDF. Runs as a
 * BullMQ job, so a transient PDF-service failure is retried with backoff.
 */
export class GenerateTicketPdfOnIssued implements EventHandler<TicketIssuedPayload> {
  constructor(private readonly pdf: PdfGenerator) {}

  async handle(payload: TicketIssuedPayload): Promise<void> {
    const { location } = await this.pdf.generateTicketPdf({
      ticketId: payload.ticketId,
      eventId: payload.eventId,
      ownerId: payload.ownerId,
    });
    console.log(`[handler] generated PDF for ticket ${payload.ticketId} -> ${location}`);
  }
}
