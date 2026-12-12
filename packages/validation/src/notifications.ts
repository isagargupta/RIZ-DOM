import { z } from "zod";

const uuid = z.uuid();

export const notificationChannelSchema = z.enum([
  "EMAIL",
  "SMS",
  "WHATSAPP",
  "PUSH",
  "IN_APP",
]);

export const notificationEventTypeSchema = z.enum([
  "RENT_DUE",
  "RENT_OVERDUE",
  "LEASE_EXPIRY_SOON",
  "MAINTENANCE_EMERGENCY",
  "LANDLORD_STATEMENT_READY",
  "LANDLORD_STATEMENT_MONTH_END",
  "GENERIC",
]);

export const notificationStatusSchema = z.enum([
  "PENDING",
  "QUEUED",
  "SENDING",
  "SENT",
  "FAILED",
  "SKIPPED",
  "CANCELLED",
]);

export const enqueueNotificationSchema = z.object({
  userId: uuid,
  channel: notificationChannelSchema.optional().default("EMAIL"),
  eventType: notificationEventTypeSchema,
  locale: z.enum(["pl", "en"]).optional(),
  idempotencyKey: z.string().trim().min(8).max(240),
  relatedEntityType: z.string().trim().max(80).optional(),
  relatedEntityId: z.string().trim().max(80).optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
  scheduledAt: z.coerce.date().optional(),
  /** Optional override; otherwise rendered from templates. */
  subject: z.string().trim().min(1).max(200).optional(),
  body: z.string().trim().min(1).max(8000).optional(),
});

export const updateNotificationPreferenceSchema = z.object({
  channel: notificationChannelSchema,
  eventType: notificationEventTypeSchema,
  enabled: z.boolean(),
});

export const scanAutomationSchema = z.object({
  asOf: z.coerce.date().optional(),
  dryRun: z.boolean().optional().default(false),
});

export type EnqueueNotificationInput = z.infer<typeof enqueueNotificationSchema>;
export type UpdateNotificationPreferenceInput = z.infer<
  typeof updateNotificationPreferenceSchema
>;
export type ScanAutomationInput = z.infer<typeof scanAutomationSchema>;
