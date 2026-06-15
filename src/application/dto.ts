import type { User } from "@/domain/user/user.entity";
import type { Event } from "@/domain/event/event.entity";
import type { Ticket } from "@/domain/ticket/ticket.entity";

/**
 * Output DTOs. The interface layer returns these, never raw aggregates — the
 * domain stays an implementation detail and we control exactly what leaks out
 * over HTTP. `isDisabled`/`isPublished`/`isValid` are surfaced as derived flags
 * straight from the entity's behavior methods.
 */

export interface UserDto {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: string;
  isDisabled: boolean;
  createdAt: string;
}

export interface EventDto {
  id: string;
  title: string;
  description: string;
  organizerId: string;
  status: string;
  isPublished: boolean;
  canSellTickets: boolean;
  startsAt: string;
  capacity: number;
  createdAt: string;
}

export interface TicketDto {
  id: string;
  eventId: string;
  ownerId: string;
  status: string;
  isValid: boolean;
  priceCents: number;
  validUntil: string;
  createdAt: string;
}

export function toUserDto(u: User): UserDto {
  return {
    id: u.id,
    name: u.name,
    email: u.email.value,
    phone: u.phone.value,
    status: u.status,
    isDisabled: u.isDisabled(),
    createdAt: u.createdAt.toISOString(),
  };
}

export function toEventDto(e: Event): EventDto {
  return {
    id: e.id,
    title: e.title,
    description: e.description,
    organizerId: e.organizerId,
    status: e.status,
    isPublished: e.isPublished(),
    canSellTickets: e.canSellTickets(),
    startsAt: e.startsAt.toISOString(),
    capacity: e.capacity,
    createdAt: e.createdAt.toISOString(),
  };
}

export function toTicketDto(t: Ticket): TicketDto {
  return {
    id: t.id,
    eventId: t.eventId,
    ownerId: t.ownerId,
    status: t.status,
    isValid: t.isValid(),
    priceCents: t.priceCents,
    validUntil: t.validUntil.toISOString(),
    createdAt: t.createdAt.toISOString(),
  };
}
