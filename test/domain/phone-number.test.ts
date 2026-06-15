import { describe, it, expect } from "vitest";
import { PhoneNumber } from "@/domain/shared/value-objects/phone-number";
import { ValidationError } from "@/domain/shared/errors";

describe("PhoneNumber", () => {
  it("strips formatting and keeps the E.164 form", () => {
    expect(PhoneNumber.create("+33 1 23 45 67 89").value).toBe("+33123456789");
    expect(PhoneNumber.create("+1 (555) 123-4567").value).toBe("+15551234567");
  });

  it.each(["123", "0123456789", "+abc", "++3312345678"])(
    "rejects invalid number %j",
    (raw) => {
      expect(() => PhoneNumber.create(raw)).toThrow(ValidationError);
    },
  );
});
