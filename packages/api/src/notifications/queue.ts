import { loadServerEnv } from "@rizdom/config";
import { createLogger } from "@rizdom/logger";

const log = createLogger({ service: "notification-queue" });

/** Best-effort BullMQ enqueue. Returns job id or null when Redis is unavailable. */
export async function enqueueBullJob(
  queueName: string,
  jobName: string,
  data: Record<string, unknown>,
): Promise<string | null> {
  const env = loadServerEnv();
  if (!env.REDIS_URL) {
    log.warn("REDIS_URL missing; job not enqueued", { queueName, jobName });
    return null;
  }
  try {
    const { Queue } = await import("bullmq");
    const IORedis = (await import("ioredis")).default;
    const connection = new IORedis(env.REDIS_URL, {
      maxRetriesPerRequest: null,
      lazyConnect: true,
    });
    await connection.connect();
    const queue = new Queue(queueName, { connection });
    const job = await queue.add(jobName, data, {
      removeOnComplete: 200,
      attempts: 5,
      backoff: { type: "exponential", delay: 2000 },
    });
    await queue.close();
    await connection.quit();
    return job.id ?? null;
  } catch (error) {
    log.warn("failed to enqueue bull job", {
      queueName,
      jobName,
      message: error instanceof Error ? error.message : "unknown",
    });
    return null;
  }
}
