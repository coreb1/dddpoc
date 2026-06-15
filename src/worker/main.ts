import "dotenv/config";
import { config } from "@/config";
import { Bootstrap } from "@/composition/bootstrap";
import { Tokens } from "@/di/tokens";
import { WorkerPool } from "@/worker/worker-pool";
import { KafkaToBullmqBridge } from "@/worker/kafka-bridge";

/**
 * Worker process (`pnpm worker`). Runs OUTSIDE Next.js: it owns the Kafka
 * consumer + BullMQ workers, so background work doesn't share a request
 * lifecycle. It resolves its event routes from the DI container, then wires the
 * pool + bridge. The single top-level call at the bottom is the entrypoint.
 */
class WorkerApplication {
  private readonly pool: WorkerPool;
  private readonly bridge: KafkaToBullmqBridge;

  constructor() {
    const routes = Bootstrap.worker().resolve(Tokens.eventRoutes);
    this.pool = new WorkerPool(routes);
    this.bridge = new KafkaToBullmqBridge(routes);
  }

  async start(): Promise<void> {
    console.log(`[worker] starting (persistence=${config.persistence})`);
    this.pool.start();
    await this.bridge.start();
    this.registerShutdown();
    console.log("[worker] ready ✅");
  }

  private registerShutdown(): void {
    const shutdown = async (signal: string) => {
      console.log(`\n[worker] ${signal} received — shutting down...`);
      await this.bridge.stop();
      await this.pool.stop();
      process.exit(0);
    };
    process.on("SIGINT", () => void shutdown("SIGINT"));
    process.on("SIGTERM", () => void shutdown("SIGTERM"));
  }
}

new WorkerApplication().start().catch((err) => {
  console.error("[worker] fatal", err);
  process.exit(1);
});
