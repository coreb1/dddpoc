/**
 * Central configuration. The single most important knob for the demo is
 * `PERSISTENCE`, which decides whether repositories talk to Postgres (Drizzle)
 * or write plain JSON files to disk — see infrastructure/persistence/factory.ts.
 */

export type PersistenceMode = "sql" | "json";

function parsePersistence(value: string | undefined): PersistenceMode {
  if (value === "json") return "json";
  return "sql"; // default
}

export const config = {
  persistence: parsePersistence(process.env.PERSISTENCE),

  databaseUrl:
    process.env.DATABASE_URL ??
    "postgres://postgres:postgres@localhost:5432/dddpoc",

  jsonDataDir: process.env.JSON_DATA_DIR ?? "./.data",

  kafka: {
    brokers: (process.env.KAFKA_BROKERS ?? "localhost:9092").split(","),
    clientId: process.env.KAFKA_CLIENT_ID ?? "dddpoc",
  },

  redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",

  externalApiFailureRate: Number(process.env.EXTERNAL_API_FAILURE_RATE ?? "0.4"),

  pdfOutputDir: process.env.PDF_OUTPUT_DIR ?? "./storage/pdfs",
} as const;
