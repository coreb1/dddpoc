import { describe, it, expect, beforeEach } from "vitest";
import { EventService } from "@/application/services/event.service";
import { User } from "@/domain/user/user.entity";
import { NotFoundError } from "@/domain/shared/errors";
import {
  InMemoryEventRepository,
  InMemoryUserRepository,
} from "../fakes/in-memory-repositories";
import { RecordingEventBus } from "../fakes/recording-event-bus";

function futureIso(days = 7) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

describe("EventService", () => {
  let events: InMemoryEventRepository;
  let users: InMemoryUserRepository;
  let bus: RecordingEventBus;
  let service: EventService;
  let organizerId: string;

  beforeEach(async () => {
    events = new InMemoryEventRepository();
    users = new InMemoryUserRepository();
    bus = new RecordingEventBus();
    service = new EventService(events, users, bus);

    const organizer = User.register({
      name: "Ada Lovelace",
      email: "ada@example.com",
      phone: "+33123456789",
    });
    await users.save(organizer);
    organizerId = organizer.id;
  });

  const newEvent = () =>
    service.create({
      title: "Clean Architecture Live",
      description: "demo",
      organizerId,
      startsAt: futureIso(7),
      endsAt: futureIso(8),
      capacity: 100,
    });

  it("requires the organizer to exist (referential integrity in the service)", async () => {
    await expect(
      service.create({
        title: "Orphan event",
        description: "",
        organizerId: "ghost",
        startsAt: futureIso(7),
        endsAt: futureIso(8),
        capacity: 10,
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("publishes event.published on the bus when publishing", async () => {
    const created = await newEvent();
    await service.publish(created.id);
    expect(bus.names()).toContain("event.published");
  });

  it("emits event.updated listing only the changed fields", async () => {
    const created = await newEvent();
    await service.update(created.id, { capacity: 250 });

    const updated = bus.published.find((e) => e.name === "event.updated");
    expect(updated?.payload).toMatchObject({ changedFields: ["capacity"] });
  });

  it("carries the new endsAt on event.updated so the worker can reschedule", async () => {
    const created = await newEvent();
    const newEndsAt = futureIso(9);
    await service.update(created.id, { endsAt: newEndsAt });

    const updated = bus.published.find((e) => e.name === "event.updated");
    expect(updated?.payload).toMatchObject({ changedFields: ["endsAt"], endsAt: newEndsAt });
  });
});
