import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { PdfGenerator } from "@/application/ports/pdf-generator";
import { config } from "@/config";
import { CircuitBreaker } from "@/infrastructure/resilience/circuit-breaker";
import { delay, maybeFail } from "@/infrastructure/external/flaky";

/**
 * Stub PdfGenerator: writes a tiny text file standing in for a real PDF. Same
 * resilience treatment as the external API — flaky + circuit-broken — so the
 * `ticket.issued` job demonstrates retry/backoff too.
 */
export class FilePdfGenerator implements PdfGenerator {
  private breaker = new CircuitBreaker({
    name: "pdf-generator",
    failureThreshold: 3,
    resetTimeoutMs: 10_000,
  });

  async generateTicketPdf(input: {
    ticketId: string;
    eventId: string;
    ownerId: string;
  }): Promise<{ location: string }> {
    return this.breaker.execute(async () => {
      await delay(200);
      maybeFail("pdf-generator.generateTicketPdf");

      await mkdir(config.pdfOutputDir, { recursive: true });
      const location = join(config.pdfOutputDir, `${input.ticketId}.pdf.txt`);
      const body = [
        "=== TICKET (stub PDF) ===",
        `Ticket:  ${input.ticketId}`,
        `Event:   ${input.eventId}`,
        `Owner:   ${input.ownerId}`,
        `Issued:  ${new Date().toISOString()}`,
      ].join("\n");
      await writeFile(location, body, "utf8");
      return { location };
    });
  }
}
