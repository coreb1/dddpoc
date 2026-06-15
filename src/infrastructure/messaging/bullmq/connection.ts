import { Redis } from "ioredis";
import { config } from "@/config";

/**
 * Shared ioredis connection for BullMQ. `maxRetriesPerRequest: null` is
 * required by BullMQ for the blocking commands its workers use.
 */
export class RedisConnection {
  private static instance: Redis | null = null;

  static getClient(): Redis {
    if (!RedisConnection.instance) {
      RedisConnection.instance = new Redis(config.redisUrl, { maxRetriesPerRequest: null });
    }
    return RedisConnection.instance;
  }
}
