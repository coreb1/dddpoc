import { DomainEvent } from "@/domain/shared/domain-event";

export interface UserRegisteredPayload {
  userId: string;
  email: string;
  name: string;
}

/** Emitted when a brand-new user is registered. */
export class UserRegistered extends DomainEvent<UserRegisteredPayload> {
  static readonly NAME = "user.registered";

  constructor(payload: UserRegisteredPayload) {
    super(UserRegistered.NAME, payload.userId, payload);
  }
}
