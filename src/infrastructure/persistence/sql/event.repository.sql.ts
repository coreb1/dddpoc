import { eq } from "drizzle-orm";
import type { EventRepository } from "@/domain/event/event.repository";
import type { Event } from "@/domain/event/event.entity";
import { SqlDatabase } from "@/infrastructure/persistence/sql/db";
import { events } from "@/infrastructure/persistence/sql/schema";
import { EventMapper } from "@/infrastructure/persistence/sql/mappers";

export class SqlEventRepository implements EventRepository {
  private db = SqlDatabase.getClient();

  async save(event: Event): Promise<void> {
    const row = EventMapper.toRow(event);
    await this.db
      .insert(events)
      .values(row)
      .onConflictDoUpdate({ target: events.id, set: row });
  }

  async findById(id: string): Promise<Event | null> {
    const row = await this.db.query.events.findFirst({ where: eq(events.id, id) });
    return row ? EventMapper.toDomain(row) : null;
  }

  async list(): Promise<Event[]> {
    const rows = await this.db.query.events.findMany();
    return rows.map(EventMapper.toDomain);
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(events).where(eq(events.id, id));
  }
}
