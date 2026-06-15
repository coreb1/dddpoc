import { ValidationError } from "@/domain/shared/errors";

/**
 * Value Object: an E.164-ish phone number, normalized to digits with a leading
 * "+". Demonstrates encapsulated validation + normalization in one place.
 */
export class PhoneNumber {
  // Very small E.164 approximation: "+" then 8–15 digits.
  private static readonly PATTERN = /^\+\d{8,15}$/;

  private constructor(public readonly value: string) {}

  static create(raw: string): PhoneNumber {
    // Strip spaces, dashes, parentheses; keep a leading "+".
    const normalized = raw.replace(/[\s\-().]/g, "");
    if (!PhoneNumber.PATTERN.test(normalized)) {
      throw new ValidationError(`Invalid phone number: "${raw}"`);
    }
    return new PhoneNumber(normalized);
  }

  equals(other: PhoneNumber): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
