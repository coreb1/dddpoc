import { config } from "@/config";
import { UserService } from "@/application/services/user.service";
import { EventService } from "@/application/services/event.service";
import { TicketService } from "@/application/services/ticket.service";
import { RepositoryFactory } from "@/infrastructure/persistence/factory";
import { KafkaEventBus } from "@/infrastructure/messaging/kafka/kafka-event-bus";

/**
 * Composition root for the HTTP/API process. The ONE place that knows about
 * concrete implementations and wires them into services via constructor
 * injection. Controllers ask `Container.instance()` for a service and stay
 * ignorant of persistence and messaging details.
 *
 * The instance is cached on `globalThis` so Next.js dev hot-reload doesn't
 * spawn a new Kafka producer + DB pool on every request.
 */
export class Container {
  readonly persistence = config.persistence;
  readonly bus: KafkaEventBus;
  readonly users: UserService;
  readonly events: EventService;
  readonly tickets: TicketService;

  private constructor() {
    const repos = new RepositoryFactory().create();
    this.bus = new KafkaEventBus();
    this.users = new UserService(repos.users, this.bus);
    this.events = new EventService(repos.events, repos.users, this.bus);
    this.tickets = new TicketService(repos.tickets, repos.events, repos.users, this.bus);
  }

  static instance(): Container {
    const store = globalThis as unknown as { __container?: Container };
    if (!store.__container) {
      store.__container = new Container();
    }
    return store.__container;
  }
}
