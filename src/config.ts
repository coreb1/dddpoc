/**
 * Central configuration, exposed as a single `config` instance. The most
 * important knob for the demo is `persistence`, which decides whether
 * repositories talk to Postgres (Drizzle) or write JSON files to disk —
 * see infrastructure/persistence/factory.ts.
 */

export type PersistenceMode = "sql" | "json";

export interface KafkaConfig {
  brokers: string[];
  clientId: string;
}

class AppConfig {
  readonly persistence: PersistenceMode;
  readonly databaseUrl: string;
  readonly jsonDataDir: string;
  readonly kafka: KafkaConfig;
  readonly redisUrl: string;
  readonly externalApiFailureRate: number;
  readonly pdfOutputDir: string;

  constructor(env: NodeJS.ProcessEnv) {
    this.persistence = AppConfig.parsePersistence(env.PERSISTENCE);
    this.databaseUrl =
      env.DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/dddpoc";
    this.jsonDataDir = env.JSON_DATA_DIR ?? "./.data";
    this.kafka = {
      brokers: (env.KAFKA_BROKERS ?? "localhost:9092").split(","),
      clientId: env.KAFKA_CLIENT_ID ?? "dddpoc",
    };
    this.redisUrl = env.REDIS_URL ?? "redis://localhost:6379";
    this.externalApiFailureRate = Number(env.EXTERNAL_API_FAILURE_RATE ?? "0.4");
    this.pdfOutputDir = env.PDF_OUTPUT_DIR ?? "./storage/pdfs";
  }

  private static parsePersistence(value: string | undefined): PersistenceMode {
    return value === "json" ? "json" : "sql";
  }
}

export const config = new AppConfig(process.env);
