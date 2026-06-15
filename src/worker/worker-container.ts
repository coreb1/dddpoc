import type { EventHandler } from "@/application/handlers/event-handler";
import { SyncUserOnRegistered } from "@/application/handlers/on-user-registered";
import { GenerateTicketPdfOnIssued } from "@/application/handlers/on-ticket-issued";
import { RecomputeOnEventUpdated } from "@/application/handlers/on-event-updated";
import { UserRegistered } from "@/domain/user/user.events";
import { TicketIssued } from "@/domain/ticket/ticket.events";
import { EventUpdated } from "@/domain/event/event.events";
import { RepositoryFactory } from "@/infrastructure/persistence/factory";
import { HttpUserApi } from "@/infrastructure/external/http-user-api";
import { FilePdfGenerator } from "@/infrastructure/external/file-pdf-generator";
import { QueueName } from "@/infrastructure/messaging/bullmq/queues";

/**
 * One mapping: which domain event flows to which queue, and which handler runs
 * the resulting job. Drives both the Kafka subscription and the BullMQ workers.
 */
export interface EventRoute {
  eventName: string;
  queue: QueueName;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  handler: EventHandler<any>;
}

/**
 * Composition root for the worker process. Wires concrete adapters into the
 * application handlers and exposes the routing table. The web process has its
 * own composition root (`Container`); they deliberately don't share one.
 */
export class WorkerContainer {
  readonly routes: EventRoute[];

  constructor() {
    const repos = new RepositoryFactory().create();

    this.routes = [
      {
        eventName: UserRegistered.NAME,
        queue: QueueName.UserSync,
        handler: new SyncUserOnRegistered(new HttpUserApi()),
      },
      {
        eventName: TicketIssued.NAME,
        queue: QueueName.PdfGenerate,
        handler: new GenerateTicketPdfOnIssued(new FilePdfGenerator()),
      },
      {
        eventName: EventUpdated.NAME,
        queue: QueueName.EventRecompute,
        handler: new RecomputeOnEventUpdated(repos.events),
      },
    ];
  }
}
