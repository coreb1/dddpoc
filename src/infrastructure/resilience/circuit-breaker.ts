/**
 * Minimal circuit breaker (hand-rolled to keep the demo dependency-free and the
 * mechanics visible). It wraps a flaky async call:
 *
 *   CLOSED     — calls pass through. N consecutive failures -> OPEN.
 *   OPEN       — calls fail fast (no downstream hit) until `resetTimeoutMs`.
 *   HALF_OPEN  — one trial call allowed; success -> CLOSED, failure -> OPEN.
 *
 * This complements BullMQ retries: retries handle *transient* blips, the
 * breaker stops us from stampeding a downstream that is *down*.
 */

export type CircuitState = "closed" | "open" | "half_open";

export class CircuitOpenError extends Error {
  constructor(name: string) {
    super(`Circuit "${name}" is OPEN — failing fast`);
    this.name = "CircuitOpenError";
  }
}

export interface CircuitBreakerOptions {
  name: string;
  failureThreshold: number; // consecutive failures before opening
  resetTimeoutMs: number; // how long to stay OPEN before a trial call
  now?: () => number; // injectable clock (tests)
}

export class CircuitBreaker {
  private state: CircuitState = "closed";
  private consecutiveFailures = 0;
  private openedAt = 0;
  private readonly now: () => number;

  constructor(private readonly opts: CircuitBreakerOptions) {
    this.now = opts.now ?? (() => Date.now());
  }

  getState(): CircuitState {
    return this.state;
  }

  async execute<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === "open") {
      if (this.now() - this.openedAt < this.opts.resetTimeoutMs) {
        throw new CircuitOpenError(this.opts.name);
      }
      // Cooldown elapsed — allow a single trial call.
      this.state = "half_open";
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (err) {
      this.onFailure();
      throw err;
    }
  }

  private onSuccess(): void {
    this.consecutiveFailures = 0;
    if (this.state !== "closed") {
      console.log(`[circuit:${this.opts.name}] -> CLOSED`);
    }
    this.state = "closed";
  }

  private onFailure(): void {
    this.consecutiveFailures += 1;
    if (
      this.state === "half_open" ||
      this.consecutiveFailures >= this.opts.failureThreshold
    ) {
      this.state = "open";
      this.openedAt = this.now();
      console.warn(
        `[circuit:${this.opts.name}] -> OPEN after ${this.consecutiveFailures} failure(s)`,
      );
    }
  }
}
