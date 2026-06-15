/**
 * Domain-level errors. These are framework-agnostic: the domain layer must not
 * know about HTTP, Next.js, Kafka, etc. The interface layer maps these to
 * transport concerns (status codes), keeping the dependency rule intact.
 */

export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** Invariant violated while constructing/mutating an entity or value object. */
export class ValidationError extends DomainError {}

/** A requested aggregate does not exist. */
export class NotFoundError extends DomainError {
  constructor(entity: string, id: string) {
    super(`${entity} with id "${id}" not found`);
  }
}

/** An operation is not allowed in the entity's current state. */
export class InvariantViolationError extends DomainError {}
