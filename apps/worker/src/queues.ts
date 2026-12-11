export const QUEUE_NAMES = [
  "notifications",
  "statements",
  "maintenance-escalation",
  "rent-reminders",
] as const;

export type QueueName = (typeof QUEUE_NAMES)[number];
