import type { EventHandler } from "@/application/handlers/event-handler";
import type { ExternalUserApi } from "@/application/ports/external-user-api";
import type { UserRegisteredPayload } from "@/domain/user/user.events";

/**
 * Use-case triggered by `user.registered`: sync the new user to a third-party
 * system. This runs inside a BullMQ job — so if `externalApi` throws, BullMQ
 * retries with backoff and the circuit breaker (inside the adapter) protects
 * us from hammering a downstream that is already failing.
 */
export class SyncUserOnRegistered implements EventHandler<UserRegisteredPayload> {
  constructor(private readonly externalApi: ExternalUserApi) {}

  async handle(payload: UserRegisteredPayload): Promise<void> {
    const { externalId } = await this.externalApi.syncUser({
      userId: payload.userId,
      email: payload.email,
      name: payload.name,
    });
    console.log(`[handler] synced user ${payload.userId} -> external ${externalId}`);
  }
}
