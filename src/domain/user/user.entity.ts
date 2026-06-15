import { AggregateRoot } from "@/domain/shared/aggregate-root";
import { InvariantViolationError } from "@/domain/shared/errors";
import { IdGenerator } from "@/domain/shared/id";
import { Email } from "@/domain/shared/value-objects/email";
import { PhoneNumber } from "@/domain/shared/value-objects/phone-number";
import { UserRegistered } from "@/domain/user/user.events";

export type UserStatus = "active" | "disabled";

/** Properties needed to reconstruct a User from storage (no events emitted). */
export interface UserProps {
  id: string;
  name: string;
  email: Email;
  phone: PhoneNumber;
  status: UserStatus;
  createdAt: Date;
}

/**
 * User aggregate root.
 *
 * Two construction paths, a recurring DDD pattern:
 *  - `register(...)` — brand new user. Enforces invariants AND records a
 *    `user.registered` domain event (a side effect of *creating* a user).
 *  - `rehydrate(props)` — rebuild from persistence. No events, no re-validation
 *    of already-trusted data; used exclusively by mappers/repositories.
 */
export class User extends AggregateRoot<string> {
  private constructor(private props: UserProps) {
    super(props.id);
  }

  // --- factories -----------------------------------------------------------

  static register(input: {
    name: string;
    email: string;
    phone: string;
  }): User {
    const name = input.name.trim();
    if (name.length < 2) {
      throw new InvariantViolationError("User name must be at least 2 characters");
    }

    const user = new User({
      id: IdGenerator.generate(),
      name,
      email: Email.create(input.email),
      phone: PhoneNumber.create(input.phone),
      status: "active",
      createdAt: new Date(),
    });

    user.recordEvent(
      new UserRegistered({
        userId: user.id,
        email: user.props.email.value,
        name: user.props.name,
      }),
    );
    return user;
  }

  static rehydrate(props: UserProps): User {
    return new User(props);
  }

  // --- behavior (business logic lives on the entity) -----------------------

  isDisabled(): boolean {
    return this.props.status === "disabled";
  }

  disable(): void {
    if (this.isDisabled()) {
      throw new InvariantViolationError("User is already disabled");
    }
    this.props.status = "disabled";
  }

  enable(): void {
    if (!this.isDisabled()) {
      throw new InvariantViolationError("User is already active");
    }
    this.props.status = "active";
  }

  changePhone(raw: string): void {
    this.props.phone = PhoneNumber.create(raw);
  }

  // --- read-only accessors (the rest of the app reads, never mutates) ------

  get name(): string {
    return this.props.name;
  }
  get email(): Email {
    return this.props.email;
  }
  get phone(): PhoneNumber {
    return this.props.phone;
  }
  get status(): UserStatus {
    return this.props.status;
  }
  get createdAt(): Date {
    return this.props.createdAt;
  }
}
