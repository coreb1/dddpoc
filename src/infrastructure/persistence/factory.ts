import { config } from "@/config";
import type { UserRepository } from "@/domain/user/user.repository";
import type { EventRepository } from "@/domain/event/event.repository";
import type { TicketRepository } from "@/domain/ticket/ticket.repository";

import { SqlUserRepository } from "@/infrastructure/persistence/sql/user.repository.sql";
import { SqlEventRepository } from "@/infrastructure/persistence/sql/event.repository.sql";
import { SqlTicketRepository } from "@/infrastructure/persistence/sql/ticket.repository.sql";

import { JsonUserRepository } from "@/infrastructure/persistence/json/user.repository.json";
import { JsonEventRepository } from "@/infrastructure/persistence/json/event.repository.json";
import { JsonTicketRepository } from "@/infrastructure/persistence/json/ticket.repository.json";

/** The bundle of repositories every use case depends on. */
export interface Repositories {
  users: UserRepository;
  events: EventRepository;
  tickets: TicketRepository;
}

/**
 * THE swap point. Reads `config.persistence` ("sql" | "json") and builds a
 * matching set of repository implementations. Everything above this line —
 * services, domain, HTTP routes — is completely unaware of which one it got.
 *
 * Want a third backend (Mongo, in-memory, DynamoDB)? Implement the three ports
 * and add one branch here. Nothing else changes.
 */
export class RepositoryFactory {
  create(): Repositories {
    switch (config.persistence) {
      case "json":
        return {
          users: new JsonUserRepository(),
          events: new JsonEventRepository(),
          tickets: new JsonTicketRepository(),
        };
      case "sql":
      default:
        return {
          users: new SqlUserRepository(),
          events: new SqlEventRepository(),
          tickets: new SqlTicketRepository(),
        };
    }
  }
}
