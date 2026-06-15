import type { EventBus } from "@/application/ports/event-bus";
import { TicketDto } from "@/application/dto";
import { InvariantViolationError, NotFoundError } from "@/domain/shared/errors";
import { Ticket } from "@/domain/ticket/ticket.entity";
import type { TicketRepository } from "@/domain/ticket/ticket.repository";
import type { EventRepository } from "@/domain/event/event.repository";
import type { UserRepository } from "@/domain/user/user.repository";

export class TicketService {
  constructor(
    private readonly tickets: TicketRepository,
    private readonly events: EventRepository,
    private readonly users: UserRepository,
    private readonly bus: EventBus,
  ) {}

  async issue(input: {
    eventId: string;
    ownerId: string;
    priceCents: number;
  }): Promise<TicketDto> {
    const event = await this.events.findById(input.eventId);
    if (!event) throw new NotFoundError("Event", input.eventId);

    const owner = await this.users.findById(input.ownerId);
    if (!owner) throw new NotFoundError("User", input.ownerId);
    if (owner.isDisabled()) {
      throw new InvariantViolationError("A disabled user cannot be issued tickets");
    }

    // Aggregate-spanning rules belong to the service, not a single entity.
    if (!event.canSellTickets()) {
      throw new InvariantViolationError(
        "Tickets can only be issued for a published, upcoming event",
      );
    }
    const sold = await this.tickets.countByEvent(event.id);
    if (sold >= event.capacity) {
      throw new InvariantViolationError("Event is sold out");
    }

    const ticket = Ticket.issue({
      eventId: event.id,
      ownerId: owner.id,
      priceCents: input.priceCents,
      validUntil: event.startsAt,
    });
    await this.tickets.save(ticket);
    // ticket.issued -> worker generates the PDF (retry + circuit breaker).
    await this.bus.publish(ticket.pullEvents());
    return TicketDto.fromDomain(ticket);
  }

  async get(id: string): Promise<TicketDto> {
    return TicketDto.fromDomain(await this.load(id));
  }

  async list(): Promise<TicketDto[]> {
    return (await this.tickets.list()).map((t) => TicketDto.fromDomain(t));
  }

  async listByEvent(eventId: string): Promise<TicketDto[]> {
    return (await this.tickets.listByEvent(eventId)).map((t) => TicketDto.fromDomain(t));
  }

  async use(id: string): Promise<TicketDto> {
    const ticket = await this.load(id);
    ticket.use();
    await this.tickets.save(ticket);
    return TicketDto.fromDomain(ticket);
  }

  async refund(id: string): Promise<TicketDto> {
    const ticket = await this.load(id);
    ticket.refund();
    await this.tickets.save(ticket);
    return TicketDto.fromDomain(ticket);
  }

  async delete(id: string): Promise<void> {
    await this.load(id);
    await this.tickets.delete(id);
  }

  private async load(id: string): Promise<Ticket> {
    const ticket = await this.tickets.findById(id);
    if (!ticket) throw new NotFoundError("Ticket", id);
    return ticket;
  }
}
