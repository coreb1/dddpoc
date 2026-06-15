import { Token } from "@/di/token";
import type { Repositories } from "@/infrastructure/persistence/factory";
import type { UserRepository } from "@/domain/user/user.repository";
import type { EventRepository } from "@/domain/event/event.repository";
import type { TicketRepository } from "@/domain/ticket/ticket.repository";
import type { EventBus } from "@/application/ports/event-bus";
import type { ExternalUserApi } from "@/application/ports/external-user-api";
import type { PdfGenerator } from "@/application/ports/pdf-generator";
import type { UserService } from "@/application/services/user.service";
import type { EventService } from "@/application/services/event.service";
import type { TicketService } from "@/application/services/ticket.service";
import type { FaultInjector } from "@/infrastructure/external/fault-injector";
import type { EventRoute } from "@/worker/event-route";

/**
 * The injection tokens. Each is typed, so `container.resolve(Tokens.userService)`
 * returns a `UserService` with no cast. Tokens are declared against *ports*
 * (interfaces) where one exists — the consumer never names a concrete class.
 */
export class Tokens {
  // persistence
  static readonly repositories = new Token<Repositories>("Repositories");
  static readonly userRepository = new Token<UserRepository>("UserRepository");
  static readonly eventRepository = new Token<EventRepository>("EventRepository");
  static readonly ticketRepository = new Token<TicketRepository>("TicketRepository");

  // messaging / external (ports)
  static readonly eventBus = new Token<EventBus>("EventBus");
  static readonly externalUserApi = new Token<ExternalUserApi>("ExternalUserApi");
  static readonly pdfGenerator = new Token<PdfGenerator>("PdfGenerator");
  static readonly faultInjector = new Token<FaultInjector>("FaultInjector");

  // application services
  static readonly userService = new Token<UserService>("UserService");
  static readonly eventService = new Token<EventService>("EventService");
  static readonly ticketService = new Token<TicketService>("TicketService");

  // worker
  static readonly eventRoutes = new Token<EventRoute[]>("EventRoutes");
}
