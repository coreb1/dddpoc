import { makeEvent, type DomainEvent } from "@/domain/shared/domain-event";

export const USER_REGISTERED = "user.registered";

export interface UserRegisteredPayload {
  userId: string;
  email: string;
  name: string;
}

export type UserRegistered = DomainEvent<UserRegisteredPayload>;

export function userRegistered(p: UserRegisteredPayload): UserRegistered {
  return makeEvent(USER_REGISTERED, p.userId, p);
}
