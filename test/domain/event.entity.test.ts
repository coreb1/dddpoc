import { describe, it, expect } from "vitest";
import { Event } from "@/domain/event/event.entity";
import { EventPublished, EventUpdated } from "@/domain/event/event.events";
import { InvariantViolationError } from "@/domain/shared/errors";

const HOUR = 60 * 60 * 1000;

function draftEvent(startsInMs = 24 * HOUR) {
  const startsAt = new Date(Date.now() + startsInMs);
  return Event.create({
    title: "Clean Architecture Live",
    description: "demo",
    organizerId: "organizer-1",
    startsAt,
    endsAt: new Date(startsAt.getTime() + 3 * HOUR),
    capacity: 100,
  });
}

describe("Event", () => {
  it("is created as a draft that cannot yet sell tickets", () => {
    const event = draftEvent();
    expect(event.isPublished()).toBe(false);
    expect(event.canSellTickets()).toBe(false);
  });

  it("publishes a future draft and records EventPublished (carrying endsAt)", () => {
    const event = draftEvent();
    event.publish();

    expect(event.isPublished()).toBe(true);
    expect(event.canSellTickets()).toBe(true);

    const published = event.pullEvents()[0];
    expect(published).toBeInstanceOf(EventPublished);
    // endsAt is in the payload so a consumer can schedule the end-of-event job.
    expect(published?.payload).toMatchObject({ endsAt: event.endsAt.toISOString() });
  });

  it("rejects creation when endsAt is not after startsAt", () => {
    const startsAt = new Date(Date.now() + 24 * HOUR);
    expect(() =>
      Event.create({
        title: "Bad window",
        description: "",
        organizerId: "o1",
        startsAt,
        endsAt: startsAt, // equal -> invalid
        capacity: 10,
      }),
    ).toThrow(InvariantViolationError);
  });

  it("records EventUpdated with endsAt change + the new endsAt in the payload", () => {
    const event = draftEvent();
    const newEndsAt = new Date(event.endsAt.getTime() + HOUR);
    event.applyUpdate({ endsAt: newEndsAt });

    const updated = event.pullEvents()[0];
    expect(updated).toBeInstanceOf(EventUpdated);
    expect(updated?.payload).toMatchObject({
      changedFields: ["endsAt"],
      endsAt: newEndsAt.toISOString(),
    });
  });

  it("rejects an update that would put endsAt at/before startsAt", () => {
    const event = draftEvent();
    expect(() => event.applyUpdate({ endsAt: event.startsAt })).toThrow(InvariantViolationError);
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
