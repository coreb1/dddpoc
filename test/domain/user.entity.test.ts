import { describe, it, expect } from "vitest";
import { User } from "@/domain/user/user.entity";
import { UserRegistered } from "@/domain/user/user.events";
import { InvariantViolationError, ValidationError } from "@/domain/shared/errors";

const valid = { name: "Ada Lovelace", email: "ada@example.com", phone: "+33123456789" };

/**
 * Entity tests: assert invariants and behavior directly on the aggregate. No
 * infrastructure involved — the domain is pure, so this is just `new` + assert.
 */
describe("User", () => {
  it("registers as active and records a UserRegistered event", () => {
    const user = User.register(valid);

    expect(user.isDisabled()).toBe(false);
    expect(user.status).toBe("active");

    const events = user.pullEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toBeInstanceOf(UserRegistered);
    expect(events[0]?.payload).toMatchObject({ userId: user.id, email: "ada@example.com" });
  });

  it("pullEvents drains the buffer (events are pulled once)", () => {
    const user = User.register(valid);
    expect(user.pullEvents()).toHaveLength(1);
    expect(user.pullEvents()).toHaveLength(0);
  });

  it("rejects an invalid email via the Email value object", () => {
    expect(() => User.register({ ...valid, email: "nope" })).toThrow(ValidationError);
  });

  it("rejects a too-short name", () => {
    expect(() => User.register({ ...valid, name: "A" })).toThrow(InvariantViolationError);
  });

  it("toggles disabled state and guards against redundant transitions", () => {
    const user = User.register(valid);

    user.disable();
    expect(user.isDisabled()).toBe(true);
    expect(() => user.disable()).toThrow(InvariantViolationError);

    user.enable();
    expect(user.isDisabled()).toBe(false);
    expect(() => user.enable()).toThrow(InvariantViolationError);
  });
});
