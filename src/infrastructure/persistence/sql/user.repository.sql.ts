import { eq } from "drizzle-orm";
import type { UserRepository } from "@/domain/user/user.repository";
import type { User } from "@/domain/user/user.entity";
import { SqlDatabase } from "@/infrastructure/persistence/sql/db";
import { users } from "@/infrastructure/persistence/sql/schema";
import { UserMapper } from "@/infrastructure/persistence/sql/mappers";

/** Drizzle/Postgres implementation of the UserRepository port. */
export class SqlUserRepository implements UserRepository {
  private db = SqlDatabase.getClient();

  async save(user: User): Promise<void> {
    const row = UserMapper.toRow(user);
    await this.db
      .insert(users)
      .values(row)
      .onConflictDoUpdate({ target: users.id, set: row });
  }

  async findById(id: string): Promise<User | null> {
    const row = await this.db.query.users.findFirst({ where: eq(users.id, id) });
    return row ? UserMapper.toDomain(row) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.db.query.users.findFirst({
      where: eq(users.email, email.toLowerCase()),
    });
    return row ? UserMapper.toDomain(row) : null;
  }

  async list(): Promise<User[]> {
    const rows = await this.db.query.users.findMany();
    return rows.map(UserMapper.toDomain);
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(users).where(eq(users.id, id));
  }
}
