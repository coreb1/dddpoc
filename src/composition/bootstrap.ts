import { Container } from "@/di/container";
import { Tokens } from "@/di/tokens";

import { RepositoryFactory } from "@/infrastructure/persistence/factory";
import { KafkaEventBus } from "@/infrastructure/messaging/kafka/kafka-event-bus";
import { FaultInjector } from "@/infrastructure/external/fault-injector";
import { HttpUserApi } from "@/infrastructure/external/http-user-api";
import { FilePdfGenerator } from "@/infrastructure/external/file-pdf-generator";

import { UserService } from "@/application/services/user.service";
import { EventService } from "@/application/services/event.service";
import { TicketService } from "@/application/services/ticket.service";

import { SyncUserOnRegistered } from "@/application/handlers/on-user-registered";
import { GenerateTicketPdfOnIssued } from "@/application/handlers/on-ticket-issued";
import { RecomputeOnEventUpdated } from "@/application/handlers/on-event-updated";
import { HandleEventEnded } from "@/application/handlers/on-event-ended";

import { UserRegistered } from "@/domain/user/user.events";
import { TicketIssued } from "@/domain/ticket/ticket.events";
import { EventPublished, EventUpdated } from "@/domain/event/event.events";
import type { EventUpdatedPayload, EventPublishedPayload } from "@/domain/event/event.events";
import { QueueName } from "@/infrastructure/messaging/bullmq/queues";

/**
 * THE composition root. The only place that names concrete classes and binds
 * them to tokens. Each process gets its own configured container, cached on
 * `globalThis` so Next.js hot-reload doesn't rebuild the DB pool / Kafka
 * producer on every request.
 *
 * To swap an implementation (e.g. an in-memory EventBus in tests, a Mongo
 * repository), you change exactly one `register(...)` line here. Services,
 * handlers, controllers and the domain are untouched — that's the payoff.
 */
export class Bootstrap {
  /** Bindings shared by every process: the repository bundle + per-aggregate ports. */
  private static registerPersistence(c: Container): void {
    c.register(Tokens.repositories, () => new RepositoryFactory().create());
    c.register(Tokens.userRepository, (ct) => ct.resolve(Tokens.repositories).users);
    c.register(Tokens.eventRepository, (ct) => ct.resolve(Tokens.repositories).events);
    c.register(Tokens.ticketRepository, (ct) => ct.resolve(Tokens.repositories).tickets);
  }

  /** Container for the web/API process: event bus + application services. */
  static web(): Container {
    const store = globalThis as unknown as { __webContainer?: Container };
    if (store.__webContainer) return store.__webContainer;

    const c = new Container();
    Bootstrap.registerPersistence(c);

    c.register(Tokens.eventBus, () => new KafkaEventBus());

    c.register(
      Tokens.userService,
      (ct) => new UserService(ct.resolve(Tokens.userRepository), ct.resolve(Tokens.eventBus)),
    );
    c.register(
      Tokens.eventService,
      (ct) =>
        new EventService(
          ct.resolve(Tokens.eventRepository),
          ct.resolve(Tokens.userRepository),
          ct.resolve(Tokens.eventBus),
        ),
    );
    c.register(
      Tokens.ticketService,
      (ct) =>
        new TicketService(
          ct.resolve(Tokens.ticketRepository),
          ct.resolve(Tokens.eventRepository),
          ct.resolve(Tokens.userRepository),
          ct.resolve(Tokens.eventBus),
        ),
    );

    store.__webContainer = c;
    return c;
  }

  /** Container for the worker process: external adapters + event-handler routes. */
  static worker(): Container {
    const store = globalThis as unknown as { __workerContainer?: Container };
    if (store.__workerContainer) return store.__workerContainer;

    const c = new Container();
    Bootstrap.registerPersistence(c);

    // FaultInjector is injected into the adapters — DI all the way down.
    c.register(Tokens.faultInjector, () => new FaultInjector());
    c.register(Tokens.externalUserApi, (ct) => new HttpUserApi(ct.resolve(Tokens.faultInjector)));
    c.register(Tokens.pdfGenerator, (ct) => new FilePdfGenerator(ct.resolve(Tokens.faultInjector)));

    c.register(Tokens.eventRoutes, (ct) => [
      {
        eventName: UserRegistered.NAME,
        queue: QueueName.UserSync,
        handler: new SyncUserOnRegistered(ct.resolve(Tokens.externalUserApi)),
      },
      {
        eventName: TicketIssued.NAME,
        queue: QueueName.PdfGenerate,
        handler: new GenerateTicketPdfOnIssued(ct.resolve(Tokens.pdfGenerator)),
      },
      {
        eventName: EventUpdated.NAME,
        queue: QueueName.EventRecompute,
        handler: new RecomputeOnEventUpdated(ct.resolve(Tokens.eventRepository)),
      },
      // --- event-driven scheduling (no cron) -------------------------------
      // On publish: schedule the end-of-event action as a delayed BullMQ job
      // that fires at endsAt.
      {
        eventName: EventPublished.NAME,
        queue: QueueName.EventEnded,
        handler: new HandleEventEnded(ct.resolve(Tokens.eventRepository)),
        replace: true,
        delayMs: (p: EventPublishedPayload) => new Date(p.endsAt).getTime() - Date.now(),
      },
      // On update where endsAt changed: re-schedule it (replace the pending
      // delayed job with one at the new endsAt).
      {
        eventName: EventUpdated.NAME,
        queue: QueueName.EventEnded,
        handler: new HandleEventEnded(ct.resolve(Tokens.eventRepository)),
        replace: true,
        shouldEnqueue: (p: EventUpdatedPayload) => p.changedFields.includes("endsAt"),
        delayMs: (p: EventUpdatedPayload) => new Date(p.endsAt).getTime() - Date.now(),
      },
    ]);

    store.__workerContainer = c;
    return c;
  }
}
