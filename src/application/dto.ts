import type { User } from "@/domain/user/user.entity";
import type { Event } from "@/domain/event/event.entity";
import type { Ticket } from "@/domain/ticket/ticket.entity";

/**
 * Output DTOs. The interface layer returns these, never raw aggregates — the
 * domain stays an implementation detail and we control exactly what leaks out
 * over HTTP. `isDisabled`/`isPublished`/`isValid` are surfaced as derived flags
 * straight from the entity's behavior methods.
 *
 * Each DTO is a class with a `fromDomain` factory (assembler pattern). Class
 * instances serialize to JSON via their public fields.
 */

export class UserDto {
  private constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly email: string,
    public readonly phone: string,
    public readonly status: string,
    public readonly isDisabled: boolean,
    public readonly createdAt: string,
  ) {}

  static fromDomain(u: User): UserDto {
    return new UserDto(
      u.id,
      u.name,
      u.email.value,
      u.phone.value,
      u.status,
      u.isDisabled(),
      u.createdAt.toISOString(),
    );
  }
}

export class EventDto {
  private constructor(
    public readonly id: string,
    public readonly title: string,
    public readonly description: string,
    public readonly organizerId: string,
    public readonly status: string,
    public readonly isPublished: boolean,
    public readonly canSellTickets: boolean,
    public readonly startsAt: string,
    public readonly endsAt: string,
    public readonly capacity: number,
    public readonly createdAt: string,
  ) {}

  static fromDomain(e: Event): EventDto {
    return new EventDto(
      e.id,
      e.title,
      e.description,
      e.organizerId,
      e.status,
      e.isPublished(),
      e.canSellTickets(),
      e.startsAt.toISOString(),
      e.endsAt.toISOString(),
      e.capacity,
      e.createdAt.toISOString(),
    );
  }
}

export class TicketDto {
  private constructor(
    public readonly id: string,
    public readonly eventId: string,
    public readonly ownerId: string,
    public readonly status: string,
    public readonly isValid: boolean,
    public readonly priceCents: number,
    public readonly validUntil: string,
    public readonly createdAt: string,
  ) {}

  static fromDomain(t: Ticket): TicketDto {
    return new TicketDto(
      t.id,
      t.eventId,
      t.ownerId,
      t.status,
      t.isValid(),
      t.priceCents,
      t.validUntil.toISOString(),
      t.createdAt.toISOString(),
    );
  }
}
