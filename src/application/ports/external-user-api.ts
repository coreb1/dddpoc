/**
 * PORT for a third-party CRM/identity provider that must be notified whenever
 * a user registers. The concrete client (an HTTP call, here mocked) lives in
 * infrastructure and is wrapped in a circuit breaker + BullMQ retries.
 */
export interface ExternalUserApi {
  /** Returns the external system's id for the synced user. */
  syncUser(input: { userId: string; email: string; name: string }): Promise<{ externalId: string }>;
}
