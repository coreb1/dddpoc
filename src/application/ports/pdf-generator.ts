/**
 * PORT for ticket PDF generation. The concrete implementation (here a stub
 * that writes a small file to disk) lives in infrastructure.
 */
export interface PdfGenerator {
  /** Returns a path/URL to the generated artifact. */
  generateTicketPdf(input: {
    ticketId: string;
    eventId: string;
    ownerId: string;
  }): Promise<{ location: string }>;
}
