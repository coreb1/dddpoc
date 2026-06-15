import "dotenv/config";
import { config } from "@/config";
import { Bootstrap } from "@/composition/bootstrap";
import { Tokens } from "@/di/tokens";
import type { Repositories } from "@/infrastructure/persistence/factory";
import { User } from "@/domain/user/user.entity";
import { Event } from "@/domain/event/event.entity";

/**
 * Seeds a user + a published event directly through the domain + repositories
 * (no HTTP, no Kafka). Works for BOTH persistence backends — proof that the
 * swap is transparent. The single top-level call is the script entrypoint.
 */
class Seeder {
  private readonly repos: Repositories;

  constructor() {
    // Resolve the repository bundle from the DI container, same as the app.
    this.repos = Bootstrap.worker().resolve(Tokens.repositories);
  }

  async run(): Promise<void> {
    console.log(`[seed] persistence=${config.persistence}`);

    const user = User.register({
      name: "Ada Lovelace",
      email: "ada@example.com",
      phone: "+33123456789",
    });
    await this.repos.users.save(user);

    const event = Event.create({
      title: "Clean Architecture Live",
      description: "A demo event",
      organizerId: user.id,
      startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // +7 days
      endsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000), // +3h
      capacity: 100,
    });
    event.publish();
    await this.repos.events.save(event);

    console.log("[seed] done:");
    console.log(`  user:  ${user.id} (${user.email.value})`);
    console.log(`  event: ${event.id} (${event.title}) — published`);
    console.log("\nTry issuing a ticket:");
    console.log(`  curl -X POST localhost:3000/api/tickets -H 'content-type: application/json' \\`);
    console.log(`    -d '{"eventId":"${event.id}","ownerId":"${user.id}","priceCents":2500}'`);
  }
}

new Seeder()
  .run()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("[seed] failed", err);
    process.exit(1);
  });
