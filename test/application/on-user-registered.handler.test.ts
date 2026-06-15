import { describe, it, expect } from "vitest";
import { SyncUserOnRegistered } from "@/application/handlers/on-user-registered";
import { FakeExternalUserApi } from "../fakes/fake-external-user-api";

/**
 * Event-handler test. The handler depends on the ExternalUserApi *port*, so a
 * fake stands in for the real HTTP downstream. We assert the side effect (the
 * call) and the failure contract (errors propagate, which is what lets BullMQ
 * retry the job).
 */
describe("SyncUserOnRegistered", () => {
  const payload = { userId: "u1", email: "ada@example.com", name: "Ada" };

  it("forwards the event payload to the external API", async () => {
    const api = new FakeExternalUserApi();
    await new SyncUserOnRegistered(api).handle(payload);

    expect(api.calls).toHaveLength(1);
    expect(api.calls[0]).toMatchObject({ userId: "u1", email: "ada@example.com" });
  });

  it("propagates failures so the job broker can retry", async () => {
    const api = new FakeExternalUserApi(1); // fail the first call
    await expect(new SyncUserOnRegistered(api).handle(payload)).rejects.toThrow();
  });
});
