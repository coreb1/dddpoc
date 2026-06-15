import { describe, it, expect } from "vitest";
import { Email } from "@/domain/shared/value-objects/email";
import { ValidationError } from "@/domain/shared/errors";

/**
 * Value Object tests: the cheapest, fastest tests in a DDD codebase. No DB, no
 * mocks — just construct and assert. They pin down a single rule each.
 */
describe("Email", () => {
  it("normalizes by trimming and lowercasing", () => {
    expect(Email.create("  Ada@Example.COM ").value).toBe("ada@example.com");
  });

  it("compares by value, not reference", () => {
    expect(Email.create("a@b.com").equals(Email.create("A@B.com"))).toBe(true);
  });

  it.each(["nope", "missing@domain", "@no-local.com", "spaces in@x.com"])(
    "rejects invalid address %j",
    (raw) => {
      expect(() => Email.create(raw)).toThrow(ValidationError);
    },
  );
});
