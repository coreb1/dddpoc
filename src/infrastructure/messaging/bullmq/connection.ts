import { Redis } from "ioredis";
import { config } from "@/config";

/**
 * Shared ioredis connection for BullMQ. `maxRetriesPerRequest: null` is
 * required by BullMQ for blocking commands used by workers.
 */
let _connection: Redis | null = null;

export function getRedis(): Redis {
  if (!_connection) {
    _connection = new Redis(config.redisUrl, { maxRetriesPerRequest: null });
  }
  return _connection;
}
