import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { config } from "@/config";
import * as schema from "@/infrastructure/persistence/sql/schema";

/**
 * Single shared connection pool + Drizzle instance. Lazily created so that
 * running the demo in `json` mode never opens a Postgres connection.
 */
let _db: ReturnType<typeof drizzle<typeof schema>> | null = null;

export function getDb() {
  if (!_db) {
    const pool = new Pool({ connectionString: config.databaseUrl });
    _db = drizzle(pool, { schema });
  }
  return _db;
}

export type Db = ReturnType<typeof getDb>;
export { schema };
