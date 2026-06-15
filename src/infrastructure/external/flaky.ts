import { config } from "@/config";

/** Simulate network latency. */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Randomly throw to imitate a flaky downstream, controlled by
 * EXTERNAL_API_FAILURE_RATE. This is what makes the retry/backoff and circuit
 * breaker observable during the demo.
 */
export function maybeFail(label: string): void {
  if (Math.random() < config.externalApiFailureRate) {
    throw new Error(`[flaky] ${label} failed (simulated)`);
  }
}
