/**
 * A typed injection token. Identity (the instance itself) is the map key, while
 * the phantom `T` carries the type the token resolves to — so `resolve(token)`
 * is fully type-safe with no casts at the call site.
 */
export class Token<T> {
  /** Phantom field: anchors `T` without emitting any runtime code. */
  declare readonly _type: T;

  constructor(public readonly name: string) {}

  toString(): string {
    return `Token(${this.name})`;
  }
}
