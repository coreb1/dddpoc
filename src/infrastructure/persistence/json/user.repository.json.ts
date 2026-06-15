import type { UserRepository } from "@/domain/user/user.repository";
import type { User } from "@/domain/user/user.entity";
import { JsonStore } from "@/infrastructure/persistence/json/json-store";
import { UserJsonMapper, type UserRecord } from "@/infrastructure/persistence/json/records";

/** JSON-file implementation of the UserRepository port. */
export class JsonUserRepository implements UserRepository {
  private store = new JsonStore<UserRecord>("users");

  async save(user: User): Promise<void> {
    await this.store.upsert(UserJsonMapper.toRecord(user));
  }

  async findById(id: string): Promise<User | null> {
    const r = await this.store.get(id);
    return r ? UserJsonMapper.toDomain(r) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const target = email.toLowerCase();
    const r = (await this.store.all()).find((x) => x.email === target);
    return r ? UserJsonMapper.toDomain(r) : null;
  }

  async list(): Promise<User[]> {
    return (await this.store.all()).map(UserJsonMapper.toDomain);
  }

  async delete(id: string): Promise<void> {
    await this.store.remove(id);
  }
}
