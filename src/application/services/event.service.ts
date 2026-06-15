import type { EventBus } from "@/application/ports/event-bus";
import { EventDto } from "@/application/dto";
import { NotFoundError } from "@/domain/shared/errors";
import { Event } from "@/domain/event/event.entity";
import type { EventRepository } from "@/domain/event/event.repository";
import type { UserRepository } from "@/domain/user/user.repository";

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly users: UserRepository,
    private readonly bus: EventBus,
  ) {}

  async create(input: {
    title: string;
    description: string;
    organizerId: string;
    startsAt: string;
    endsAt: string;
    capacity: number;
  }): Promise<EventDto> {
    // Referential integrity across aggregates lives in the service.
    const organizer = await this.users.findById(input.organizerId);
    if (!organizer) throw new NotFoundError("User", input.organizerId);

    const event = Event.create({
      title: input.title,
      description: input.description,
      organizerId: input.organizerId,
      startsAt: new Date(input.startsAt),
      endsAt: new Date(input.endsAt),
      capacity: input.capacity,
    });
    await this.events.save(event);
    return EventDto.fromDomain(event);
  }

  async get(id: string): Promise<EventDto> {
    return EventDto.fromDomain(await this.load(id));
  }

  async list(): Promise<EventDto[]> {
    return (await this.events.list()).map((e) => EventDto.fromDomain(e));
  }

  async publish(id: string): Promise<EventDto> {
    const event = await this.load(id);
    event.publish();
    await this.events.save(event);
    await this.bus.publish(event.pullEvents()); // -> event.published on Kafka
    return EventDto.fromDomain(event);
  }

  async update(
    id: string,
    patch: {
      title?: string;
      description?: string;
      startsAt?: string;
      endsAt?: string;
      capacity?: number;
    },
  ): Promise<EventDto> {
    const event = await this.load(id);
    event.applyUpdate({
      title: patch.title,
      description: patch.description,
      startsAt: patch.startsAt ? new Date(patch.startsAt) : undefined,
      endsAt: patch.endsAt ? new Date(patch.endsAt) : undefined,
      capacity: patch.capacity,
    });
    await this.events.save(event);
    // event.updated -> worker recomputes derived fields in the backend.
    await this.bus.publish(event.pullEvents());
    return EventDto.fromDomain(event);
  }

  async cancel(id: string): Promise<EventDto> {
    const event = await this.load(id);
    event.cancel();
    await this.events.save(event);
    return EventDto.fromDomain(event);
  }

  async delete(id: string): Promise<void> {
    await this.load(id);
    await this.events.delete(id);
  }

  private async load(id: string): Promise<Event> {
    const event = await this.events.findById(id);
    if (!event) throw new NotFoundError("Event", id);
    return event;
  }
}
