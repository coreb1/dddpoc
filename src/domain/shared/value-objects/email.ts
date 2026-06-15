import { ValidationError } from "@/domain/shared/errors";

/**
 * Value Object: an email address that is *guaranteed valid by construction*.
 * Once you hold an `Email`, you never need to re-check it. Equality is by value.
 */
export class Email {
  private static readonly PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  private constructor(public readonly value: string) {}

  static create(raw: string): Email {
    const normalized = raw.trim().toLowerCase();
    if (!Email.PATTERN.test(normalized)) {
      throw new ValidationError(`Invalid email address: "${raw}"`);
    }
    return new Email(normalized);
  }

  equals(other: Email): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
