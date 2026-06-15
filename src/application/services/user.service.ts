import type { EventBus } from "@/application/ports/event-bus";
import { UserDto } from "@/application/dto";
import { NotFoundError, InvariantViolationError } from "@/domain/shared/errors";
import { Email } from "@/domain/shared/value-objects/email";
import { User } from "@/domain/user/user.entity";
import type { UserRepository } from "@/domain/user/user.repository";

/**
 * Application service (use-case orchestrator). It:
 *   1. coordinates the domain (User aggregate) and repositories,
 *   2. enforces *cross-aggregate* rules the entity can't see alone
 *      (e.g. email uniqueness — a repository query),
 *   3. publishes the domain events the aggregate recorded.
 *
 * It contains NO business invariants that belong on the entity, and NO
 * knowledge of HTTP or Kafka — only the injected ports.
 */
export class UserService {
  constructor(
    private readonly users: UserRepository,
    private readonly bus: EventBus,
  ) {}

  async register(input: { name: string; email: string; phone: string }): Promise<UserDto> {
    // Cross-aggregate invariant: uniqueness needs a repository lookup.
    const normalized = Email.create(input.email);
    const existing = await this.users.findByEmail(normalized.value);
    if (existing) {
      throw new InvariantViolationError(`Email "${normalized.value}" is already registered`);
    }

    const user = User.register(input);
    await this.users.save(user);

    // Publish AFTER the write succeeds. The worker turns `user.registered`
    // into the external-API sync job (retry + circuit breaker).
    await this.bus.publish(user.pullEvents());

    return UserDto.fromDomain(user);
  }

  async get(id: string): Promise<UserDto> {
    return UserDto.fromDomain(await this.load(id));
  }

  async list(): Promise<UserDto[]> {
    return (await this.users.list()).map((u) => UserDto.fromDomain(u));
  }

  async disable(id: string): Promise<UserDto> {
    const user = await this.load(id);
    user.disable();
    await this.users.save(user);
    return UserDto.fromDomain(user);
  }

  async enable(id: string): Promise<UserDto> {
    const user = await this.load(id);
    user.enable();
    await this.users.save(user);
    return UserDto.fromDomain(user);
  }

  async delete(id: string): Promise<void> {
    await this.load(id); // 404 if missing
    await this.users.delete(id);
  }

  private async load(id: string): Promise<User> {
    const user = await this.users.findById(id);
    if (!user) throw new NotFoundError("User", id);
    return user;
  }
}
