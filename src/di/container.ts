import type { Token } from "@/di/token";

/** A factory builds a value, possibly resolving its own dependencies from `c`. */
export type Factory<T> = (c: Container) => T;

interface Registration<T> {
  factory: Factory<T>;
  singleton: boolean;
  instance?: T;
}

/**
 * Minimal hand-rolled IoC container — the DI *mechanism*.
 *
 * - `register(token, factory)` binds a token to a factory. Factories receive
 *   the container, so a binding can resolve its own dependencies.
 * - `resolve(token)` returns the value. Singletons (the default) are built once
 *   and cached lazily — nothing connects to Postgres/Kafka until first asked.
 *
 * Bindings are declared in one place (the composition root, `Bootstrap`), so
 * swapping any implementation is a one-line change there and nothing else.
 *
 * Registrations are keyed by the token's stable `name`, NOT by object identity.
 * Next.js dev (HMR / per-route bundling) can evaluate the tokens module more
 * than once, creating distinct Token instances; the container itself is cached
 * on globalThis. Keying by name keeps resolution working across reloads.
 */
export class Container {
  private readonly registrations = new Map<string, Registration<unknown>>();

  register<T>(token: Token<T>, factory: Factory<T>, options?: { singleton?: boolean }): this {
    this.registrations.set(token.name, {
      factory: factory as Factory<unknown>,
      singleton: options?.singleton ?? true,
    });
    return this;
  }

  resolve<T>(token: Token<T>): T {
    const registration = this.registrations.get(token.name) as Registration<T> | undefined;
    if (!registration) {
      throw new Error(`No binding registered for ${token.toString()}`);
    }
    if (!registration.singleton) {
      return registration.factory(this);
    }
    if (registration.instance === undefined) {
      registration.instance = registration.factory(this);
    }
    return registration.instance;
  }
}
