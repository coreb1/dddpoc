import { randomUUID } from "node:crypto";

/**
 * Tiny helper for generating identities. The domain owns identity creation so
 * an aggregate is valid (has an id) the moment it is constructed, rather than
 * waiting for the database to assign one.
 */
export function newId(): string {
  return randomUUID();
}
