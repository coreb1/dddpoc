import type { Event } from "@/domain/event/event.entity";

export interface EventRepository {
  save(event: Event): Promise<void>;
  findById(id: string): Promise<Event | null>;
  list(): Promise<Event[]>;
  delete(id: string): Promise<void>;
}
