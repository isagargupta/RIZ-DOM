import {
  processMaintenanceEscalations,
  processNotificationDelivery,
  scanLeaseExpiry,
  scanMonthEndStatements,
  scanRentReminders,
} from "@rizdom/api";
import { createLogger } from "@rizdom/logger";
import type { Job } from "bullmq";

const log = createLogger({ service: "worker-handlers" });

export async function handleQueueJob(
  queueName: string,
  job: Job,
): Promise<Record<string, unknown>> {
  log.info("processing job", { queue: queueName, jobId: job.id, name: job.name });

  switch (queueName) {
    case "notifications": {
      const notificationId = String(job.data.notificationId ?? "");
      if (!notificationId) {
        return { accepted: true, processed: false, reason: "missing-notificationId" };
      }
      const notification = await processNotificationDelivery(notificationId);
      return {
        accepted: true,
        processed: true,
        notificationId: notification.id,
        status: notification.status,
      };
    }
    case "rent-reminders": {
      if (job.name === "scan" || job.name === "scan-rent") {
        const result = await scanRentReminders(null, { asOf: job.data.asOf });
        return { accepted: true, processed: true, ...result, results: undefined };
      }
      return { accepted: true, processed: true, reason: "scan-complete-ack", data: job.data };
    }
    case "maintenance-escalation": {
      const result = await processMaintenanceEscalations();
      return { accepted: true, processed: true, ...result };
    }
    case "statements": {
      if (job.name === "scan" || job.name === "month-end") {
        const result = await scanMonthEndStatements(null, { asOf: job.data.asOf });
        return { accepted: true, processed: true, periodLabel: result.periodLabel, count: result.count };
      }
      // Also run lease expiry on the statements cadence as an automation sweep.
      if (job.name === "lease-expiry") {
        const result = await scanLeaseExpiry(null, { asOf: job.data.asOf });
        return { accepted: true, processed: true, count: result.count };
      }
      return { accepted: true, processed: true, reason: "statements-ack", data: job.data };
    }
    default:
      return { accepted: true, processed: false, reason: "unknown-queue" };
  }
}
