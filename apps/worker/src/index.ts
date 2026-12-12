import { Queue, Worker } from "bullmq";
import IORedis from "ioredis";
import { loadServerEnv } from "@rizdom/config";
import { createLogger } from "@rizdom/logger";
import { handleQueueJob } from "./handlers";
import { QUEUE_NAMES } from "./queues";

const log = createLogger({ service: "worker" });

async function main(): Promise<void> {
  const env = loadServerEnv();
  if (!env.REDIS_URL) {
    log.warn("REDIS_URL is not set. The worker is idle and no jobs are processed.");
    return;
  }

  const connection = new IORedis(env.REDIS_URL, { maxRetriesPerRequest: null });

  for (const name of QUEUE_NAMES) {
    new Queue(name, { connection });
    new Worker(
      name,
      async (job) => handleQueueJob(name, job),
      { connection },
    );
  }

  log.info("worker started", { queues: QUEUE_NAMES });
}

main().catch((error: unknown) => {
  log.error("worker failed to start", {
    message: error instanceof Error ? error.message : "unknown",
  });
  process.exitCode = 1;
});
