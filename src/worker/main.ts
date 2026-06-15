import "dotenv/config";
import { startWorkers } from "@/worker/processors";
import { startKafkaConsumer } from "@/worker/kafka-consumer";

/**
 * Worker process entry point (`pnpm worker`). Runs OUTSIDE Next.js: it owns the
 * Kafka consumer + BullMQ workers. Keep it separate from the web process so
 * background work doesn't share a request lifecycle.
 */
async function main() {
  console.log(`[worker] starting (persistence=${process.env.PERSISTENCE ?? "sql"})`);

  const workers = startWorkers();
  const consumer = await startKafkaConsumer();

  const shutdown = async (signal: string) => {
    console.log(`\n[worker] ${signal} received — shutting down...`);
    await consumer.disconnect().catch(() => undefined);
    await Promise.all(workers.map((w) => w.close().catch(() => undefined)));
    process.exit(0);
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));

  console.log("[worker] ready ✅");
}

main().catch((err) => {
  console.error("[worker] fatal", err);
  process.exit(1);
});
