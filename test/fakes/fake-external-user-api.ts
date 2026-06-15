import type { ExternalUserApi } from "@/application/ports/external-user-api";

/**
 * A test double for the ExternalUserApi port. Records the calls it received and
 * can be told to fail a number of times first — handy for testing handlers and
 * retry behavior without a real HTTP downstream.
 */
export class FakeExternalUserApi implements ExternalUserApi {
  readonly calls: Array<{ userId: string; email: string; name: string }> = [];

  constructor(private failuresBeforeSuccess = 0) {}

  async syncUser(input: {
    userId: string;
    email: string;
    name: string;
  }): Promise<{ externalId: string }> {
    this.calls.push(input);
    if (this.failuresBeforeSuccess > 0) {
      this.failuresBeforeSuccess -= 1;
      throw new Error("fake external API failure");
    }
    return { externalId: `ext_${input.userId}` };
  }
}
