import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { config } from "@/config";
import * as schema from "@/infrastructure/persistence/sql/schema";

export type Db = ReturnType<typeof drizzle<typeof schema>>;

/**
 * Single shared connection pool + Drizzle instance. Lazily created so that
 * running the demo in `json` mode never opens a Postgres connection.
 */
export class SqlDatabase {
  private static instance: Db | null = null;

  static getClient(): Db {
    if (!SqlDatabase.instance) {
      const pool = new Pool({ connectionString: config.databaseUrl });
      SqlDatabase.instance = drizzle(pool, { schema });
    }
    return SqlDatabase.instance;
  }
}

export { schema };
