import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { PdfGenerator } from "@/application/ports/pdf-generator";
import { config } from "@/config";
import { CircuitBreaker } from "@/infrastructure/resilience/circuit-breaker";
import { FaultInjector } from "@/infrastructure/external/fault-injector";

/**
 * Stub PdfGenerator: writes a tiny text file standing in for a real PDF. Same
 * resilience treatment as the external API — flaky + circuit-broken — so the
 * `ticket.issued` job demonstrates retry/backoff too.
 */
export class FilePdfGenerator implements PdfGenerator {
  private readonly breaker = new CircuitBreaker({
    name: "pdf-generator",
    failureThreshold: 3,
    resetTimeoutMs: 10_000,
  });

  constructor(private readonly faults: FaultInjector = new FaultInjector()) {}

  async generateTicketPdf(input: {
    ticketId: string;
    eventId: string;
    ownerId: string;
  }): Promise<{ location: string }> {
    return this.breaker.execute(async () => {
      await this.faults.delay(200);
      this.faults.maybeFail("pdf-generator.generateTicketPdf");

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
