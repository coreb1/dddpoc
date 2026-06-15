import type { User } from "@/domain/user/user.entity";

/**
 * Repository PORT. The domain declares *what* it needs from storage; it does
 * not care whether that is Postgres or a JSON file. Both infrastructure
 * implementations satisfy this same interface, which is exactly what lets the
 * `PERSISTENCE` switch swap them with zero changes to services or the domain.
 */
export interface UserRepository {
  save(user: User): Promise<void>;
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  list(): Promise<User[]>;
  delete(id: string): Promise<void>;
}
