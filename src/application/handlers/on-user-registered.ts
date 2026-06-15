import type { ExternalUserApi } from "@/application/ports/external-user-api";
import type { UserRegisteredPayload } from "@/domain/user/user.events";

/**
 * Use-case triggered by `user.registered`: sync the new user to a third-party
 * system. This is the work a BullMQ job runs — so if `externalApi` throws,
 * BullMQ retries with backoff and the circuit breaker (inside the adapter)
 * protects us from hammering a downstream that is already failing.
 */
export function makeOnUserRegistered(deps: { externalApi: ExternalUserApi }) {
  return async function onUserRegistered(payload: UserRegisteredPayload): Promise<void> {
    const { externalId } = await deps.externalApi.syncUser({
      userId: payload.userId,
      email: payload.email,
      name: payload.name,
    });
    console.log(`[handler] synced user ${payload.userId} -> external ${externalId}`);
  };
}
