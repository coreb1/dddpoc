import { config } from "@/config";

/**
 * Simulates a flaky downstream: random failures + latency. This is what makes
 * the retry/backoff and circuit breaker observable during the demo. The
 * failure probability comes from EXTERNAL_API_FAILURE_RATE.
 */
export class FaultInjector {
  constructor(private readonly failureRate: number = config.externalApiFailureRate) {}

  /** Simulate network latency. */
  delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /** Randomly throw to imitate a flaky downstream. */
  maybeFail(label: string): void {
    if (Math.random() < this.failureRate) {
      throw new Error(`[fault] ${label} failed (simulated)`);
    }
  }
}
