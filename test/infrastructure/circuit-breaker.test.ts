import { describe, it, expect, beforeEach } from "vitest";
import { CircuitBreaker, CircuitOpenError } from "@/infrastructure/resilience/circuit-breaker";

/**
 * Infrastructure unit test. The breaker takes an injectable clock (`now`), so
 * we drive time deterministically — no fake timers, no flakiness. This is DI
 * paying off again: a seam (the clock) makes a time-based policy testable.
 */
describe("CircuitBreaker", () => {
  let clock: number;
  let breaker: CircuitBreaker;

  const boom = () => Promise.reject(new Error("downstream down"));
  const ok = () => Promise.resolve("ok");

  beforeEach(() => {
    clock = 0;
    breaker = new CircuitBreaker({
      name: "test",
      failureThreshold: 2,
      resetTimeoutMs: 1_000,
      now: () => clock,
    });
  });

  it("opens after the failure threshold and then fails fast", async () => {
    await expect(breaker.execute(boom)).rejects.toThrow("downstream down");
    await expect(breaker.execute(boom)).rejects.toThrow("downstream down");
    expect(breaker.getState()).toBe("open");

    // While open, the wrapped fn is never called — it fails fast.
    let called = false;
    await expect(
      breaker.execute(async () => {
        called = true;
        return "should not run";
      }),
    ).rejects.toBeInstanceOf(CircuitOpenError);
    expect(called).toBe(false);
  });

  it("half-opens after the reset timeout and closes on a successful trial", async () => {
    await breaker.execute(boom).catch(() => undefined);
    await breaker.execute(boom).catch(() => undefined);
    expect(breaker.getState()).toBe("open");

    clock += 1_000; // cooldown elapsed
    await expect(breaker.execute(ok)).resolves.toBe("ok");
    expect(breaker.getState()).toBe("closed");
  });

  it("re-opens if the half-open trial call also fails", async () => {
    await breaker.execute(boom).catch(() => undefined);
    await breaker.execute(boom).catch(() => undefined);

    clock += 1_000;
    await breaker.execute(boom).catch(() => undefined); // half-open trial fails
    expect(breaker.getState()).toBe("open");
  });
});
