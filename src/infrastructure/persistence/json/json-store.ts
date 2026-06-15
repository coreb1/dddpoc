import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { config } from "@/config";

/**
 * Dead-simple file-backed collection: one JSON file per entity type, holding a
 * map of id -> record. It exists to prove the point of the repository port —
 * the domain and services are identical whether this or Postgres backs them.
 *
 * Writes are serialized through a per-file promise chain to avoid clobbering
 * concurrent writes (good enough for a single-process demo; not for prod).
 */
export class JsonStore<TRecord extends { id: string }> {
  private readonly file: string;
  private writeChain: Promise<unknown> = Promise.resolve();

  constructor(collection: string) {
    this.file = join(config.jsonDataDir, `${collection}.json`);
  }

  private async readAll(): Promise<Record<string, TRecord>> {
    try {
      const raw = await readFile(this.file, "utf8");
      return JSON.parse(raw) as Record<string, TRecord>;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return {};
      throw err;
    }
  }

  private async writeAll(data: Record<string, TRecord>): Promise<void> {
    await mkdir(dirname(this.file), { recursive: true });
    await writeFile(this.file, JSON.stringify(data, null, 2), "utf8");
  }

  /** Run a read-modify-write atomically with respect to other mutations. */
  private mutate<T>(fn: (data: Record<string, TRecord>) => T): Promise<T> {
    const next = this.writeChain.then(async () => {
      const data = await this.readAll();
      const result = fn(data);
      await this.writeAll(data);
      return result;
    });
    // Keep the chain alive even if this mutation rejects.
    this.writeChain = next.catch(() => undefined);
    return next;
  }

  async upsert(record: TRecord): Promise<void> {
    await this.mutate((data) => {
      data[record.id] = record;
    });
  }

  async get(id: string): Promise<TRecord | undefined> {
    const data = await this.readAll();
    return data[id];
  }

  async all(): Promise<TRecord[]> {
    return Object.values(await this.readAll());
  }

  async remove(id: string): Promise<void> {
    await this.mutate((data) => {
      delete data[id];
    });
  }
}
