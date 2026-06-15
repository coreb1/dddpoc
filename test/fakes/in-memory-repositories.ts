import type { UserRepository } from "@/domain/user/user.repository";
import type { EventRepository } from "@/domain/event/event.repository";
import type { TicketRepository } from "@/domain/ticket/ticket.repository";
import type { User } from "@/domain/user/user.entity";
import type { Event } from "@/domain/event/event.entity";
import type { Ticket } from "@/domain/ticket/ticket.entity";

/**
 * In-memory test doubles for the repository ports. Because services depend on
 * the *interface*, these stand in for Postgres/JSON with zero changes to the
 * code under test — the whole reason ports exist. Fast, deterministic, no I/O.
 */

export class InMemoryUserRepository implements UserRepository {
  private readonly store = new Map<string, User>();

  async save(user: User): Promise<void> {
    this.store.set(user.id, user);
  }
  async findById(id: string): Promise<User | null> {
    return this.store.get(id) ?? null;
  }
  async findByEmail(email: string): Promise<User | null> {
    const target = email.toLowerCase();
    for (const user of this.store.values()) {
      if (user.email.value === target) return user;
    }
    return null;
  }
  async list(): Promise<User[]> {
    return [...this.store.values()];
  }
  async delete(id: string): Promise<void> {
    this.store.delete(id);
  }
}

export class InMemoryEventRepository implements EventRepository {
  private readonly store = new Map<string, Event>();

  async save(event: Event): Promise<void> {
    this.store.set(event.id, event);
  }
  async findById(id: string): Promise<Event | null> {
    return this.store.get(id) ?? null;
  }
  async list(): Promise<Event[]> {
    return [...this.store.values()];
  }
  async delete(id: string): Promise<void> {
    this.store.delete(id);
  }
}

export class InMemoryTicketRepository implements TicketRepository {
  private readonly store = new Map<string, Ticket>();

  async save(ticket: Ticket): Promise<void> {
    this.store.set(ticket.id, ticket);
  }
  async findById(id: string): Promise<Ticket | null> {
    return this.store.get(id) ?? null;
  }
  async list(): Promise<Ticket[]> {
    return [...this.store.values()];
  }
  async listByEvent(eventId: string): Promise<Ticket[]> {
    return [...this.store.values()].filter((t) => t.eventId === eventId);
  }
  async countByEvent(eventId: string): Promise<number> {
    return [...this.store.values()].filter((t) => t.eventId === eventId).length;
  }
  async delete(id: string): Promise<void> {
    this.store.delete(id);
  }
}
