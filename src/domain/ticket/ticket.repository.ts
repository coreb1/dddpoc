import type { Ticket } from "@/domain/ticket/ticket.entity";

export interface TicketRepository {
  save(ticket: Ticket): Promise<void>;
  findById(id: string): Promise<Ticket | null>;
  list(): Promise<Ticket[]>;
  listByEvent(eventId: string): Promise<Ticket[]>;
  countByEvent(eventId: string): Promise<number>;
  delete(id: string): Promise<void>;
}
