import { config } from "@/config";
import { UserService } from "@/application/services/user.service";
import { EventService } from "@/application/services/event.service";
import { TicketService } from "@/application/services/ticket.service";
import { createRepositories } from "@/infrastructure/persistence/factory";
import { KafkaEventBus } from "@/infrastructure/messaging/kafka/kafka-event-bus";

/**
 * Composition root for the HTTP/API process. This is the ONE place that knows
 * about concrete implementations and wires them into services via constructor
 * injection. Route handlers ask the container for a service and stay ignorant
 * of persistence and messaging details.
 *
 * Cached on `globalThis` so Next.js dev hot-reload doesn't spawn a new Kafka
 * producer + DB pool on every request.
 */
function build() {
  const repos = createRepositories();
  const bus = new KafkaEventBus();

  return {
    persistence: config.persistence,
    bus,
    users: new UserService(repos.users, bus),
    events: new EventService(repos.events, repos.users, bus),
    tickets: new TicketService(repos.tickets, repos.events, repos.users, bus),
  };
}

type Container = ReturnType<typeof build>;

const globalForContainer = globalThis as unknown as { __container?: Container };

export function getContainer(): Container {
  if (!globalForContainer.__container) {
    globalForContainer.__container = build();
  }
  return globalForContainer.__container;
}
