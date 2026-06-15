import { Email } from "@/domain/shared/value-objects/email";
import { PhoneNumber } from "@/domain/shared/value-objects/phone-number";
import { User, type UserStatus } from "@/domain/user/user.entity";
import { Event, type EventStatus } from "@/domain/event/event.entity";
import { Ticket, type TicketStatus } from "@/domain/ticket/ticket.entity";

/**
 * JSON "records" are the plain, serializable persistence model for disk
 * storage (dates as ISO strings). Same role as the Drizzle schema + SQL
 * mappers, just for a different backend — note the domain side is untouched.
 */

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: UserStatus;
  createdAt: string;
}

export interface EventRecord {
  id: string;
  title: string;
  description: string;
  organizerId: string;
  status: EventStatus;
  startsAt: string;
  endsAt: string;
  capacity: number;
  createdAt: string;
}

export interface TicketRecord {
  id: string;
  eventId: string;
  ownerId: string;
  status: TicketStatus;
  priceCents: number;
  validUntil: string;
  createdAt: string;
}

export class UserJsonMapper {
  static toRecord(u: User): UserRecord {
    return {
      id: u.id,
      name: u.name,
      email: u.email.value,
      phone: u.phone.value,
      status: u.status,
      createdAt: u.createdAt.toISOString(),
    };
  }

  static toDomain(r: UserRecord): User {
    return User.rehydrate({
      id: r.id,
      name: r.name,
      email: Email.create(r.email),
      phone: PhoneNumber.create(r.phone),
      status: r.status,
      createdAt: new Date(r.createdAt),
    });
  }
}

export class EventJsonMapper {
  static toRecord(e: Event): EventRecord {
    return {
      id: e.id,
      title: e.title,
      description: e.description,
      organizerId: e.organizerId,
      status: e.status,
      startsAt: e.startsAt.toISOString(),
      endsAt: e.endsAt.toISOString(),
      capacity: e.capacity,
      createdAt: e.createdAt.toISOString(),
    };
  }

  static toDomain(r: EventRecord): Event {
    return Event.rehydrate({
      id: r.id,
      title: r.title,
      description: r.description,
      organizerId: r.organizerId,
      status: r.status,
      startsAt: new Date(r.startsAt),
      endsAt: new Date(r.endsAt),
      capacity: r.capacity,
      createdAt: new Date(r.createdAt),
    });
  }
}

export class TicketJsonMapper {
  static toRecord(t: Ticket): TicketRecord {
    return {
      id: t.id,
      eventId: t.eventId,
      ownerId: t.ownerId,
      status: t.status,
      priceCents: t.priceCents,
      validUntil: t.validUntil.toISOString(),
      createdAt: t.createdAt.toISOString(),
    };
  }

  static toDomain(r: TicketRecord): Ticket {
    return Ticket.rehydrate({
      id: r.id,
      eventId: r.eventId,
      ownerId: r.ownerId,
      status: r.status,
      priceCents: r.priceCents,
      validUntil: new Date(r.validUntil),
      createdAt: new Date(r.createdAt),
    });
  }
}
