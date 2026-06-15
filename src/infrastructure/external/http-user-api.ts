import type { ExternalUserApi } from "@/application/ports/external-user-api";
import { CircuitBreaker } from "@/infrastructure/resilience/circuit-breaker";
import { FaultInjector } from "@/infrastructure/external/fault-injector";

/**
 * Mock adapter for the ExternalUserApi port. In a real system this would be an
 * HTTP client (fetch/axios). Here it just logs, sleeps, and randomly fails.
 *
 * The downstream call is wrapped in a CircuitBreaker so that once the fake API
 * has failed enough times in a row, we fail fast instead of waiting on it.
 */
export class HttpUserApi implements ExternalUserApi {
  private readonly breaker = new CircuitBreaker({
    name: "external-user-api",
    failureThreshold: 3,
    resetTimeoutMs: 10_000,
  });

  constructor(private readonly faults: FaultInjector = new FaultInjector()) {}

  async syncUser(input: {
    userId: string;
    email: string;
    name: string;
  }): Promise<{ externalId: string }> {
    return this.breaker.execute(async () => {
      console.log(`[external-api] POST /users (email=${input.email})`);
      await this.faults.delay(150);
      this.faults.maybeFail("external-user-api.syncUser");
      return { externalId: `ext_${input.userId.slice(0, 8)}` };
    });
  }
}
