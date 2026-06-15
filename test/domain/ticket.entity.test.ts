import { describe, it, expect } from "vitest";
import { Ticket } from "@/domain/ticket/ticket.entity";
import { TicketIssued } from "@/domain/ticket/ticket.events";
import { InvariantViolationError } from "@/domain/shared/errors";

const HOUR = 60 * 60 * 1000;

function issuedTicket(validInMs = 24 * HOUR) {
  return Ticket.issue({
    eventId: "event-1",
    ownerId: "owner-1",
    priceCents: 2500,
    validUntil: new Date(Date.now() + validInMs),
  });
}

describe("Ticket", () => {
  it("is valid while issued and not yet expired, and records TicketIssued", () => {
    const ticket = issuedTicket();
    expect(ticket.isValid()).toBe(true);
    expect(ticket.pullEvents()[0]).toBeInstanceOf(TicketIssued);
  });

  it("is invalid once expired", () => {
    expect(issuedTicket(-HOUR).isValid()).toBe(false);
  });

  it("can be used once, then is no longer valid", () => {
    const ticket = issuedTicket();
    ticket.use();
    expect(ticket.status).toBe("used");
    expect(ticket.isValid()).toBe(false);
    expect(() => ticket.use()).toThrow(InvariantViolationError);
  });

  it("cannot refund a used ticket", () => {
    const ticket = issuedTicket();
    ticket.use();
    expect(() => ticket.refund()).toThrow(InvariantViolationError);
  });

  it("rejects a negative price at issue time", () => {
    expect(() =>
      Ticket.issue({ eventId: "e", ownerId: "o", priceCents: -1, validUntil: new Date() }),
    ).toThrow(InvariantViolationError);
  });
});
