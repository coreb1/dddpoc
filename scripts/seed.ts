import "dotenv/config";
import { config } from "@/config";
import { createRepositories } from "@/infrastructure/persistence/factory";
import { User } from "@/domain/user/user.entity";
import { Event } from "@/domain/event/event.entity";

/**
 * Seeds a user + a published event directly through the domain + repositories
 * (no HTTP, no Kafka). Handy for trying ticket issuance immediately. Works for
 * BOTH persistence backends — proof that the swap is transparent.
 */
async function main() {
  console.log(`[seed] persistence=${config.persistence}`);
  const repos = createRepositories();

  const user = User.register({
    name: "Ada Lovelace",
    email: "ada@example.com",
    phone: "+33123456789",
  });
  await repos.users.save(user);

  const event = Event.create({
    title: "Clean Architecture Live",
    description: "A demo event",
    organizerId: user.id,
    startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // +7 days
    capacity: 100,
  });
  event.publish();
  await repos.events.save(event);

  console.log("[seed] done:");
  console.log(`  user:  ${user.id} (${user.email.value})`);
  console.log(`  event: ${event.id} (${event.title}) — published`);
  console.log("\nTry issuing a ticket:");
  console.log(
    `  curl -X POST localhost:3000/api/tickets -H 'content-type: application/json' \\`,
  );
  console.log(
    `    -d '{"eventId":"${event.id}","ownerId":"${user.id}","priceCents":2500}'`,
  );
  process.exit(0);
}

main().catch((err) => {
  console.error("[seed] failed", err);
  process.exit(1);
});
