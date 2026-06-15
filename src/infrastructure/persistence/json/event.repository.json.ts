import type { EventRepository } from "@/domain/event/event.repository";
import type { Event } from "@/domain/event/event.entity";
import { JsonStore } from "@/infrastructure/persistence/json/json-store";
import { EventJsonMapper, type EventRecord } from "@/infrastructure/persistence/json/records";

export class JsonEventRepository implements EventRepository {
  private store = new JsonStore<EventRecord>("events");

  async save(event: Event): Promise<void> {
    await this.store.upsert(EventJsonMapper.toRecord(event));
  }

  async findById(id: string): Promise<Event | null> {
    const r = await this.store.get(id);
    return r ? EventJsonMapper.toDomain(r) : null;
  }

  async list(): Promise<Event[]> {
    return (await this.store.all()).map(EventJsonMapper.toDomain);
  }

  async delete(id: string): Promise<void> {
    await this.store.remove(id);
  }
}
