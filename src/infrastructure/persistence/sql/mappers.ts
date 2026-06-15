import type { InferSelectModel } from "drizzle-orm";
import { Email } from "@/domain/shared/value-objects/email";
import { PhoneNumber } from "@/domain/shared/value-objects/phone-number";
import { User } from "@/domain/user/user.entity";
import { Event } from "@/domain/event/event.entity";
import { Ticket } from "@/domain/ticket/ticket.entity";
import { users, events, tickets } from "@/infrastructure/persistence/sql/schema";

/**
 * Mappers: the only place that knows BOTH the DB row shape and the domain
 * shape. `toDomain` uses `rehydrate` (trusted data, no events). `toRow`
 * flattens value objects back to primitives for storage.
 */

type UserRow = InferSelectModel<typeof users>;
type EventRow = InferSelectModel<typeof events>;
type TicketRow = InferSelectModel<typeof tickets>;

export class UserMapper {
  static toDomain(row: UserRow): User {
    return User.rehydrate({
      id: row.id,
      name: row.name,
      email: Email.create(row.email),
      phone: PhoneNumber.create(row.phone),
      status: row.status,
      createdAt: row.createdAt,
    });
  }

  static toRow(user: User): UserRow {
    return {
      id: user.id,
      name: user.name,
      email: user.email.value,
      phone: user.phone.value,
      status: user.status,
      createdAt: user.createdAt,
    };
  }
}

export class EventMapper {
  static toDomain(row: EventRow): Event {
    return Event.rehydrate({
      id: row.id,
      title: row.title,
      description: row.description,
      organizerId: row.organizerId,
      status: row.status,
      startsAt: row.startsAt,
      endsAt: row.endsAt,
      capacity: row.capacity,
      createdAt: row.createdAt,
    });
  }

  static toRow(event: Event): EventRow {
    return {
      id: event.id,
      title: event.title,
      description: event.description,
      organizerId: event.organizerId,
      status: event.status,
      startsAt: event.startsAt,
      endsAt: event.endsAt,
      capacity: event.capacity,
      createdAt: event.createdAt,
    };
  }
}

export class TicketMapper {
  static toDomain(row: TicketRow): Ticket {
    return Ticket.rehydrate({
      id: row.id,
      eventId: row.eventId,
      ownerId: row.ownerId,
      status: row.status,
      priceCents: row.priceCents,
      validUntil: row.validUntil,
      createdAt: row.createdAt,
    });
  }

  static toRow(ticket: Ticket): TicketRow {
    return {
      id: ticket.id,
      eventId: ticket.eventId,
      ownerId: ticket.ownerId,
      status: ticket.status,
      priceCents: ticket.priceCents,
      validUntil: ticket.validUntil,
      createdAt: ticket.createdAt,
    };
  }
}
