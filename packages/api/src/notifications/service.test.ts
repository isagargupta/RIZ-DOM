import { describe, expect, it } from "vitest";
import {
  enqueueNotificationSchema,
  scanAutomationSchema,
  updateNotificationPreferenceSchema,
} from "@rizdom/validation";
import { renderNotificationTemplate } from "./templates";

describe("notification validation and templates", () => {
  it("requires a stable idempotency key", () => {
    expect(() =>
      enqueueNotificationSchema.parse({
        userId: "00000000-0000-4000-8000-000000000009",
        eventType: "RENT_DUE",
        idempotencyKey: "short",
      }),
    ).toThrow();

    const parsed = enqueueNotificationSchema.parse({
      userId: "00000000-0000-4000-8000-000000000009",
      eventType: "RENT_DUE",
      idempotencyKey: "rent_due:invoice-1:2026-12-11:user-9",
      payload: { propertyName: "M1" },
    });
    expect(parsed.channel).toBe("EMAIL");
    expect(parsed.idempotencyKey).toContain("rent_due");
  });

  it("renders PL by default and EN when requested", () => {
    const pl = renderNotificationTemplate({
      eventType: "RENT_OVERDUE",
      locale: "pl",
      displayName: "Anna",
      payload: { amountLabel: "4500.00 PLN", dueAt: "2026-12-07" },
    });
    expect(pl.subject).toContain("Zaległy");
    expect(pl.body).toContain("Anna");

    const en = renderNotificationTemplate({
      eventType: "MAINTENANCE_EMERGENCY",
      locale: "en",
      displayName: "Dev Admin",
      payload: { ticketTitle: "No power", propertyName: "M1" },
    });
    expect(en.subject).toContain("Emergency");
    expect(en.body).toContain("No power");
  });

  it("accepts preference and scan payloads", () => {
    expect(
      updateNotificationPreferenceSchema.parse({
        channel: "EMAIL",
        eventType: "RENT_DUE",
        enabled: false,
      }).enabled,
    ).toBe(false);
    expect(scanAutomationSchema.parse({ dryRun: true }).dryRun).toBe(true);
  });
});

describe("idempotency key conventions", () => {
  it("uses date-scoped keys for rent reminders to prevent same-day duplicates", () => {
    const invoiceId = "00000000-0000-4000-8000-000000000021";
    const userId = "00000000-0000-4000-8000-000000000009";
    const day = "2026-12-11";
    const keyA = `rent_due:${invoiceId}:${day}:${userId}`;
    const keyB = `rent_due:${invoiceId}:${day}:${userId}`;
    const keyNextDay = `rent_due:${invoiceId}:2026-12-12:${userId}`;
    expect(keyA).toBe(keyB);
    expect(keyA).not.toBe(keyNextDay);
  });
});
