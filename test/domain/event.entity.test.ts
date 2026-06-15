import { describe, it, expect } from "vitest";
import { Event } from "@/domain/event/event.entity";
import { EventPublished, EventUpdated } from "@/domain/event/event.events";
import { InvariantViolationError } from "@/domain/shared/errors";

const HOUR = 60 * 60 * 1000;

function draftEvent(startsInMs = 24 * HOUR) {
  return Event.create({
    title: "Clean Architecture Live",
    description: "demo",
    organizerId: "organizer-1",
    startsAt: new Date(Date.now() + startsInMs),
    capacity: 100,
  });
}

describe("Event", () => {
  it("is created as a draft that cannot yet sell tickets", () => {
    const event = draftEvent();
    expect(event.isPublished()).toBe(false);
    expect(event.canSellTickets()).toBe(false);
  });

  it("publishes a future draft and records EventPublished", () => {
    const event = draftEvent();
    event.publish();

    expect(event.isPublished()).toBe(true);
    expect(event.canSellTickets()).toBe(true);
    expect(event.pullEvents()[0]).toBeInstanceOf(EventPublished);
  });

  it("refuses to publish twice or to publish a past event", () => {
    const published = draftEvent();
    published.publish();
    expect(() => published.publish()).toThrow(InvariantViolationError);

    const past = draftEvent(-HOUR);
    expect(() => past.publish()).toThrow(InvariantViolationError);
  });

  it("records EventUpdated only for fields that actually changed", () => {
    const event = draftEvent();
    event.applyUpdate({ capacity: 150, title: "Clean Architecture Live" }); // title unchanged

    const events = event.pullEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toBeInstanceOf(EventUpdated);
    expect(events[0]?.payload).toMatchObject({ changedFields: ["capacity"] });
  });

  it("emits no event when an update changes nothing", () => {
    const event = draftEvent();
    event.applyUpdate({});
    expect(event.pullEvents()).toHaveLength(0);
  });

  it("rejects a non-positive capacity", () => {
    expect(() => draftEvent().applyUpdate({ capacity: 0 })).toThrow(InvariantViolationError);
  });
});
