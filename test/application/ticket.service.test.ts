import { describe, it, expect, beforeEach } from "vitest";
import { TicketService } from "@/application/services/ticket.service";
import { User } from "@/domain/user/user.entity";
import { Event } from "@/domain/event/event.entity";
import { InvariantViolationError, NotFoundError } from "@/domain/shared/errors";
import {
  InMemoryEventRepository,
  InMemoryTicketRepository,
  InMemoryUserRepository,
} from "../fakes/in-memory-repositories";
import { RecordingEventBus } from "../fakes/recording-event-bus";

const DAY = 24 * 60 * 60 * 1000;

describe("TicketService", () => {
  let tickets: InMemoryTicketRepository;
  let events: InMemoryEventRepository;
  let users: InMemoryUserRepository;
  let bus: RecordingEventBus;
  let service: TicketService;
  let owner: User;

  beforeEach(async () => {
    tickets = new InMemoryTicketRepository();
    events = new InMemoryEventRepository();
    users = new InMemoryUserRepository();
    bus = new RecordingEventBus();
    service = new TicketService(tickets, events, users, bus);

    owner = User.register({
      name: "Ada Lovelace",
      email: "ada@example.com",
      phone: "+33123456789",
    });
    await users.save(owner);
  });

  /** Build a published, upcoming event with the given capacity. */
  async function publishedEvent(capacity = 100): Promise<Event> {
    const event = Event.create({
      title: "Clean Architecture Live",
      description: "demo",
      organizerId: owner.id,
      startsAt: new Date(Date.now() + 7 * DAY),
      endsAt: new Date(Date.now() + 7 * DAY + 3 * 60 * 60 * 1000),
      capacity,
    });
    event.publish();
    await events.save(event);
    return event;
  }

  it("issues a ticket for a published event and publishes ticket.issued", async () => {
    const event = await publishedEvent();
    const dto = await service.issue({ eventId: event.id, ownerId: owner.id, priceCents: 2500 });

    expect(dto.isValid).toBe(true);
    expect(await tickets.countByEvent(event.id)).toBe(1);
    expect(bus.names()).toEqual(["ticket.issued"]);
  });

  it("refuses to oversell beyond capacity", async () => {
    const event = await publishedEvent(1);
    await service.issue({ eventId: event.id, ownerId: owner.id, priceCents: 2500 });

    await expect(
      service.issue({ eventId: event.id, ownerId: owner.id, priceCents: 2500 }),
    ).rejects.toBeInstanceOf(InvariantViolationError);
  });

  it("refuses to issue for an unpublished (draft) event", async () => {
    const draft = Event.create({
      title: "Draft",
      description: "",
      organizerId: owner.id,
      startsAt: new Date(Date.now() + 7 * DAY),
      endsAt: new Date(Date.now() + 7 * DAY + 3 * 60 * 60 * 1000),
      capacity: 10,
    });
    await events.save(draft);

    await expect(
      service.issue({ eventId: draft.id, ownerId: owner.id, priceCents: 1000 }),
    ).rejects.toBeInstanceOf(InvariantViolationError);
  });

  it("refuses to issue to a disabled user", async () => {
    const event = await publishedEvent();
    owner.disable();
    await users.save(owner);

    await expect(
      service.issue({ eventId: event.id, ownerId: owner.id, priceCents: 1000 }),
    ).rejects.toBeInstanceOf(InvariantViolationError);
  });

  it("throws NotFoundError for an unknown event", async () => {
    await expect(
      service.issue({ eventId: "ghost", ownerId: owner.id, priceCents: 1000 }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
