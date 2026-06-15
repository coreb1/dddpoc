import { randomUUID } from "node:crypto";

/**
 * Generates aggregate identities. The domain owns identity creation so an
 * aggregate is valid (has an id) the moment it is constructed, rather than
 * waiting for the database to assign one.
 */
export class IdGenerator {
  static generate(): string {
    return randomUUID();
  }
}
