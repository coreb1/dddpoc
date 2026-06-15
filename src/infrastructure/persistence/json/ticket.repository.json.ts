import type { TicketRepository } from "@/domain/ticket/ticket.repository";
import type { Ticket } from "@/domain/ticket/ticket.entity";
import { JsonStore } from "@/infrastructure/persistence/json/json-store";
import { TicketJsonMapper, type TicketRecord } from "@/infrastructure/persistence/json/records";

export class JsonTicketRepository implements TicketRepository {
  private store = new JsonStore<TicketRecord>("tickets");

  async save(ticket: Ticket): Promise<void> {
    await this.store.upsert(TicketJsonMapper.toRecord(ticket));
  }

  async findById(id: string): Promise<Ticket | null> {
    const r = await this.store.get(id);
    return r ? TicketJsonMapper.toDomain(r) : null;
  }

  async list(): Promise<Ticket[]> {
    return (await this.store.all()).map(TicketJsonMapper.toDomain);
  }

  async listByEvent(eventId: string): Promise<Ticket[]> {
    return (await this.store.all())
      .filter((r) => r.eventId === eventId)
      .map(TicketJsonMapper.toDomain);
  }

  async countByEvent(eventId: string): Promise<number> {
    return (await this.store.all()).filter((r) => r.eventId === eventId).length;
  }

  async delete(id: string): Promise<void> {
    await this.store.remove(id);
  }
}
