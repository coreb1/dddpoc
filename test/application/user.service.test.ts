import { describe, it, expect, beforeEach } from "vitest";
import { UserService } from "@/application/services/user.service";
import { UserRegistered } from "@/domain/user/user.events";
import { InvariantViolationError, NotFoundError } from "@/domain/shared/errors";
import { InMemoryUserRepository } from "../fakes/in-memory-repositories";
import { RecordingEventBus } from "../fakes/recording-event-bus";

const input = { name: "Ada Lovelace", email: "ada@example.com", phone: "+33123456789" };

/**
 * Application-service tests: the use-case layer wired to in-memory port fakes.
 * No DB, no Kafka — yet we can assert persistence side effects (via the fake
 * repo) and published events (via the recording bus). This is the core payoff
 * of ports + DI for testing "features".
 */
describe("UserService", () => {
  let users: InMemoryUserRepository;
  let bus: RecordingEventBus;
  let service: UserService;

  beforeEach(() => {
    users = new InMemoryUserRepository();
    bus = new RecordingEventBus();
    service = new UserService(users, bus);
  });

  it("registers a user, persists it, and publishes user.registered", async () => {
    const dto = await service.register(input);

    expect(dto.isDisabled).toBe(false);
    expect(await users.findByEmail("ada@example.com")).not.toBeNull();
    expect(bus.published).toHaveLength(1);
    expect(bus.published[0]).toBeInstanceOf(UserRegistered);
  });

  it("enforces email uniqueness (a cross-aggregate rule the service owns)", async () => {
    await service.register(input);
    await expect(service.register({ ...input, name: "Someone Else" })).rejects.toBeInstanceOf(
      InvariantViolationError,
    );
    // The failed attempt published nothing extra.
    expect(bus.names()).toEqual(["user.registered"]);
  });

  it("disables a user", async () => {
    const created = await service.register(input);
    const disabled = await service.disable(created.id);
    expect(disabled.isDisabled).toBe(true);
  });

  it("throws NotFoundError for an unknown id", async () => {
    await expect(service.get("missing")).rejects.toBeInstanceOf(NotFoundError);
  });
});
