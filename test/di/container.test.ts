import { describe, it, expect } from "vitest";
import { Container } from "@/di/container";
import { Token } from "@/di/token";
import { Tokens } from "@/di/tokens";
import { UserService } from "@/application/services/user.service";
import { InMemoryUserRepository } from "../fakes/in-memory-repositories";
import { RecordingEventBus } from "../fakes/recording-event-bus";

describe("Container (IoC mechanism)", () => {
  it("resolves a registered binding", () => {
    const token = new Token<number>("answer");
    const c = new Container().register(token, () => 42);
    expect(c.resolve(token)).toBe(42);
  });

  it("caches singletons but rebuilds transients", () => {
    const singleton = new Token<object>("singleton");
    const transient = new Token<object>("transient");
    const c = new Container()
      .register(singleton, () => ({}))
      .register(transient, () => ({}), { singleton: false });

    expect(c.resolve(singleton)).toBe(c.resolve(singleton)); // same instance
    expect(c.resolve(transient)).not.toBe(c.resolve(transient)); // fresh each time
  });

  it("throws for an unregistered token", () => {
    expect(() => new Container().resolve(new Token("nope"))).toThrow(/No binding/);
  });

  it("assembles a real feature entirely from fakes (the DI payoff)", async () => {
    // Bind the same tokens the app uses — but to in-memory test doubles.
    const bus = new RecordingEventBus();
    const c = new Container()
      .register(Tokens.userRepository, () => new InMemoryUserRepository())
      .register(Tokens.eventBus, () => bus)
      .register(
        Tokens.userService,
        (ct) => new UserService(ct.resolve(Tokens.userRepository), ct.resolve(Tokens.eventBus)),
      );

    const service = c.resolve(Tokens.userService);
    await service.register({ name: "Ada Lovelace", email: "ada@example.com", phone: "+33123456789" });

    // The service ran against fakes wired purely through the container.
    expect(bus.names()).toEqual(["user.registered"]);
  });
});
