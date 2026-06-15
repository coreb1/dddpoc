import { count, eq } from "drizzle-orm";
import type { TicketRepository } from "@/domain/ticket/ticket.repository";
import type { Ticket } from "@/domain/ticket/ticket.entity";
import { SqlDatabase } from "@/infrastructure/persistence/sql/db";
import { tickets } from "@/infrastructure/persistence/sql/schema";
import { TicketMapper } from "@/infrastructure/persistence/sql/mappers";

export class SqlTicketRepository implements TicketRepository {
  private db = SqlDatabase.getClient();

  async save(ticket: Ticket): Promise<void> {
    const row = TicketMapper.toRow(ticket);
    await this.db
      .insert(tickets)
      .values(row)
      .onConflictDoUpdate({ target: tickets.id, set: row });
  }

  async findById(id: string): Promise<Ticket | null> {
    const row = await this.db.query.tickets.findFirst({ where: eq(tickets.id, id) });
    return row ? TicketMapper.toDomain(row) : null;
  }

  async list(): Promise<Ticket[]> {
    const rows = await this.db.query.tickets.findMany();
    return rows.map(TicketMapper.toDomain);
  }

  async listByEvent(eventId: string): Promise<Ticket[]> {
    const rows = await this.db.query.tickets.findMany({
      where: eq(tickets.eventId, eventId),
    });
    return rows.map(TicketMapper.toDomain);
  }

  async countByEvent(eventId: string): Promise<number> {
    const [row] = await this.db
      .select({ value: count() })
      .from(tickets)
      .where(eq(tickets.eventId, eventId));
    return row?.value ?? 0;
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(tickets).where(eq(tickets.id, id));
  }
}
