import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep server-only native deps (pg, kafkajs, bullmq) out of the bundle.
  serverExternalPackages: ["pg", "kafkajs", "bullmq", "ioredis"],
};

export default nextConfig;
