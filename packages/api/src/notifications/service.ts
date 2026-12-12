import { hasPermission, type SessionPayload } from "@rizdom/auth";
import { getPrisma, withRlsContext } from "@rizdom/database";
import { createLogger } from "@rizdom/logger";
import {
  enqueueNotificationSchema,
  scanAutomationSchema,
  updateNotificationPreferenceSchema,
} from "@rizdom/validation";
import { ForbiddenError, NotFoundError, ValidationError } from "../errors";
import { deliverViaProvider } from "./providers";
import { enqueueBullJob } from "./queue";
import { renderNotificationTemplate, type TemplateLocale } from "./templates";

const log = createLogger({ service: "notifications" });

type Tx = Parameters<Parameters<typeof withRlsContext>[2]>[0];

function assertStaffNotifications(actor: SessionPayload) {
  if (
    !hasPermission(actor.roles, "portal.admin") &&
    !hasPermission(actor.roles, "audit.read") &&
    !actor.roles.includes("SUPER_ADMIN") &&
    !actor.roles.includes("ADMIN")
  ) {
    throw new ForbiddenError();
  }
}

function asLocale(value: string | null | undefined): TemplateLocale {
  return value === "en" ? "en" : "pl";
}

function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

async function isChannelEnabled(
  tx: Tx,
  userId: string,
  channel: "EMAIL" | "SMS" | "WHATSAPP" | "PUSH" | "IN_APP",
  eventType: string,
): Promise<boolean> {
  const pref = await tx.notificationPreference.findUnique({
    where: {
      userId_channel_eventType: {
        userId,
        channel,
        eventType: eventType as never,
      },
    },
  });
  return pref?.enabled ?? true;
}

/**
 * Create or return an existing notification by idempotencyKey, then best-effort enqueue.
 * Never marks SENT here — delivery is worker/provider owned.
 */
export async function enqueueNotification(input: unknown) {
  const parsed = enqueueNotificationSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Notification enqueue payload is invalid.");

  const prisma = getPrisma();
  return withRlsContext(prisma, parsed.data.userId, async (tx) => {
    const existing = await tx.notification.findUnique({
      where: { idempotencyKey: parsed.data.idempotencyKey },
      include: { attempts: { orderBy: { attemptNumber: "asc" } } },
    });
    if (existing) {
      log.info("notification deduped by idempotencyKey", {
        notificationId: existing.id,
        key: parsed.data.idempotencyKey,
      });
      return { notification: existing, created: false };
    }

    const user = await tx.user.findFirst({
      where: { id: parsed.data.userId, deletedAt: null },
    });
    if (!user) throw new NotFoundError("User not found.");

    const locale = asLocale(parsed.data.locale ?? user.locale);
    const rendered = renderNotificationTemplate({
      eventType: parsed.data.eventType,
      locale,
      displayName: user.displayName,
      payload: parsed.data.payload,
    });

    const notification = await tx.notification.create({
      data: {
        userId: user.id,
        channel: parsed.data.channel,
        eventType: parsed.data.eventType,
        locale,
        subject: parsed.data.subject ?? rendered.subject,
        body: parsed.data.body ?? rendered.body,
        status: "PENDING",
        idempotencyKey: parsed.data.idempotencyKey,
        relatedEntityType: parsed.data.relatedEntityType,
        relatedEntityId: parsed.data.relatedEntityId,
        payload: parsed.data.payload
          ? (JSON.parse(JSON.stringify(parsed.data.payload)) as object)
          : undefined,
        scheduledAt: parsed.data.scheduledAt,
      },
      include: { attempts: true },
    });

    const queueJobId = await enqueueBullJob("notifications", "deliver", {
      notificationId: notification.id,
    });
    if (queueJobId) {
      const queued = await tx.notification.update({
        where: { id: notification.id },
        data: { status: "QUEUED", queueJobId },
        include: { attempts: true },
      });
      return { notification: queued, created: true };
    }

    return { notification, created: true };
  });
}

/** Deliver one notification (worker path). Idempotent for already SENT/SKIPPED/CANCELLED. */
export async function processNotificationDelivery(notificationId: string) {
  const prisma = getPrisma();
  return withRlsContext(prisma, "00000000-0000-4000-8000-000000000001", async (tx) => {
    const notification = await tx.notification.findUnique({
      where: { id: notificationId },
      include: {
        user: { select: { id: true, email: true, displayName: true, locale: true } },
        attempts: { orderBy: { attemptNumber: "desc" }, take: 1 },
      },
    });
    if (!notification) throw new NotFoundError("Notification not found.");
    if (["SENT", "SKIPPED", "CANCELLED"].includes(notification.status)) {
      return notification;
    }

    const enabled = await isChannelEnabled(
      tx,
      notification.userId,
      notification.channel,
      notification.eventType,
    );
    if (!enabled) {
      return tx.notification.update({
        where: { id: notification.id },
        data: { status: "SKIPPED", lastError: "User preference disabled this channel/event." },
      });
    }

    const attemptNumber = (notification.attempts[0]?.attemptNumber ?? 0) + 1;
    await tx.notification.update({
      where: { id: notification.id },
      data: { status: "SENDING" },
    });

    const result = await deliverViaProvider({
      channel: notification.channel,
      toEmail: notification.user.email,
      subject: notification.subject,
      body: notification.body,
    });

    await tx.notificationDeliveryAttempt.create({
      data: {
        notificationId: notification.id,
        attemptNumber,
        status: result.status,
        provider: result.provider,
        providerRef: result.providerRef,
        error: result.error,
      },
    });

    const updated = await tx.notification.update({
      where: { id: notification.id },
      data: {
        status: result.status,
        sentAt: result.status === "SENT" ? new Date() : notification.sentAt,
        lastError: result.error ?? null,
      },
      include: { attempts: { orderBy: { attemptNumber: "asc" } } },
    });

    log.info("notification delivery processed", {
      notificationId: notification.id,
      status: updated.status,
      provider: result.provider,
      attemptNumber,
    });

    return updated;
  });
}

export async function listNotificationsForStaff(actor: SessionPayload) {
  assertStaffNotifications(actor);
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) =>
    tx.notification.findMany({
      include: {
        user: { select: { id: true, email: true, displayName: true } },
        attempts: { orderBy: { attemptNumber: "asc" } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
  );
}

export async function listNotificationsForUser(actor: SessionPayload) {
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) =>
    tx.notification.findMany({
      where: { userId: actor.userId },
      include: { attempts: { orderBy: { attemptNumber: "asc" } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  );
}

export async function listPreferencesForUser(actor: SessionPayload) {
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) =>
    tx.notificationPreference.findMany({
      where: { userId: actor.userId },
      orderBy: [{ eventType: "asc" }, { channel: "asc" }],
    }),
  );
}

export async function upsertNotificationPreference(actor: SessionPayload, input: unknown) {
  const parsed = updateNotificationPreferenceSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Preference payload is invalid.");

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) =>
    tx.notificationPreference.upsert({
      where: {
        userId_channel_eventType: {
          userId: actor.userId,
          channel: parsed.data.channel,
          eventType: parsed.data.eventType,
        },
      },
      update: { enabled: parsed.data.enabled },
      create: {
        userId: actor.userId,
        channel: parsed.data.channel,
        eventType: parsed.data.eventType,
        enabled: parsed.data.enabled,
      },
    }),
  );
}

/** Notify staff + reporter on emergency escalation. */
export async function notifyMaintenanceEmergency(input: {
  ticketId: string;
  title: string;
  propertyName: string;
  reportedByUserId?: string | null;
}) {
  const prisma = getPrisma();
  const staff = await prisma.user.findMany({
    where: {
      deletedAt: null,
      roles: {
        some: {
          revokedAt: null,
          role: { in: ["ADMIN", "OPERATIONS_MANAGER", "PROPERTY_MANAGER", "CUSTOMER_SUPPORT"] },
        },
      },
    },
    select: { id: true },
    take: 50,
  });

  const recipients = new Set(staff.map((u) => u.id));
  if (input.reportedByUserId) recipients.add(input.reportedByUserId);

  const results = [];
  for (const userId of recipients) {
    results.push(
      await enqueueNotification({
        userId,
        channel: "EMAIL",
        eventType: "MAINTENANCE_EMERGENCY",
        idempotencyKey: `maintenance_emergency:${input.ticketId}:${userId}`,
        relatedEntityType: "MaintenanceTicket",
        relatedEntityId: input.ticketId,
        payload: {
          ticketTitle: input.title,
          propertyName: input.propertyName,
        },
      }),
    );
  }
  return results;
}

export async function notifyLandlordStatementReady(input: {
  statementId: string;
  landlordUserId: string;
  periodLabel: string;
}) {
  return enqueueNotification({
    userId: input.landlordUserId,
    channel: "EMAIL",
    eventType: "LANDLORD_STATEMENT_READY",
    idempotencyKey: `landlord_statement_ready:${input.statementId}`,
    relatedEntityType: "LandlordStatement",
    relatedEntityId: input.statementId,
    payload: { periodLabel: input.periodLabel },
  });
}

function moneyLabel(amountMinor: number, currency: string) {
  return `${(amountMinor / 100).toFixed(2)} ${currency}`;
}

/**
 * Scan rent invoices for due/overdue reminders. Uses date-scoped idempotency keys.
 */
export async function scanRentReminders(actor: SessionPayload | null, input: unknown = {}) {
  if (actor) assertStaffNotifications(actor);
  const parsed = scanAutomationSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Scan payload is invalid.");
  const asOf = parsed.data.asOf ?? new Date();
  const today = dayKey(asOf);

  const prisma = getPrisma();
  const invoices = await prisma.rentInvoice.findMany({
    where: {
      deletedAt: null,
      status: { in: ["ISSUED", "PARTIALLY_PAID", "OVERDUE"] },
    },
    include: {
      property: { select: { name: true } },
      tenancy: {
        include: {
          tenants: {
            include: { tenant: { include: { user: { select: { id: true } } } } },
          },
        },
      },
    },
    take: 500,
  });

  const enqueued = [];
  for (const invoice of invoices) {
    const dueAt = invoice.dueAt;
    const isOverdue = dueAt.getTime() < asOf.getTime();
    const isDueSoon =
      !isOverdue && dueAt.getTime() - asOf.getTime() <= 3 * 24 * 60 * 60 * 1000;
    if (!isOverdue && !isDueSoon) continue;

    const eventType = isOverdue ? "RENT_OVERDUE" : "RENT_DUE";
    const tenantUserIds = invoice.tenancy.tenants
      .map((t) => t.tenant.user?.id)
      .filter((id): id is string => Boolean(id));

    for (const userId of tenantUserIds) {
      const key = `${eventType.toLowerCase()}:${invoice.id}:${today}:${userId}`;
      if (parsed.data.dryRun) {
        enqueued.push({ dryRun: true, key, eventType, userId });
        continue;
      }
      enqueued.push(
        await enqueueNotification({
          userId,
          channel: "EMAIL",
          eventType,
          idempotencyKey: key,
          relatedEntityType: "RentInvoice",
          relatedEntityId: invoice.id,
          payload: {
            propertyName: invoice.property.name,
            amountLabel: moneyLabel(invoice.amountMinor, invoice.currency),
            dueAt: dueAt.toISOString(),
          },
        }),
      );
    }
  }

  await enqueueBullJob("rent-reminders", "scan-complete", {
    asOf: asOf.toISOString(),
    count: enqueued.length,
  });

  return { asOf, count: enqueued.length, results: enqueued };
}

/** Notify PM + tenants when leases end within 30 days. */
export async function scanLeaseExpiry(actor: SessionPayload | null, input: unknown = {}) {
  if (actor) assertStaffNotifications(actor);
  const parsed = scanAutomationSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Scan payload is invalid.");
  const asOf = parsed.data.asOf ?? new Date();
  const horizon = new Date(asOf.getTime() + 30 * 24 * 60 * 60 * 1000);
  const today = dayKey(asOf);

  const prisma = getPrisma();
  const tenancies = await prisma.tenancy.findMany({
    where: {
      deletedAt: null,
      status: { in: ["ACTIVE", "NOTICE_GIVEN"] },
      endsOn: { gte: asOf, lte: horizon },
    },
    include: {
      property: {
        select: {
          name: true,
          management: {
            where: { endsAt: null },
            select: { managerUserId: true },
          },
        },
      },
      tenants: {
        include: { tenant: { include: { user: { select: { id: true } } } } },
      },
    },
    take: 500,
  });

  const enqueued = [];
  for (const tenancy of tenancies) {
    const recipients = new Set<string>();
    for (const link of tenancy.tenants) {
      if (link.tenant.user?.id) recipients.add(link.tenant.user.id);
    }
    for (const m of tenancy.property.management) recipients.add(m.managerUserId);

    for (const userId of recipients) {
      const key = `lease_expiry_soon:${tenancy.id}:${today}:${userId}`;
      if (parsed.data.dryRun) {
        enqueued.push({ dryRun: true, key, userId });
        continue;
      }
      enqueued.push(
        await enqueueNotification({
          userId,
          channel: "EMAIL",
          eventType: "LEASE_EXPIRY_SOON",
          idempotencyKey: key,
          relatedEntityType: "Tenancy",
          relatedEntityId: tenancy.id,
          payload: {
            propertyName: tenancy.property.name,
            endsOn: tenancy.endsOn?.toISOString().slice(0, 10) ?? "",
          },
        }),
      );
    }
  }

  return { asOf, count: enqueued.length, results: enqueued };
}

/** Month-end hook: remind finance managers to generate landlord statements. */
export async function scanMonthEndStatements(actor: SessionPayload | null, input: unknown = {}) {
  if (actor) assertStaffNotifications(actor);
  const parsed = scanAutomationSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Scan payload is invalid.");
  const asOf = parsed.data.asOf ?? new Date();
  const periodLabel = `${asOf.getUTCFullYear()}-${String(asOf.getUTCMonth() + 1).padStart(2, "0")}`;

  const prisma = getPrisma();
  const finance = await prisma.user.findMany({
    where: {
      deletedAt: null,
      roles: {
        some: {
          revokedAt: null,
          role: { in: ["FINANCE_MANAGER", "ADMIN", "SUPER_ADMIN"] },
        },
      },
    },
    select: { id: true },
    take: 50,
  });

  const enqueued = [];
  for (const user of finance) {
    const key = `landlord_statement_month_end:${periodLabel}:${user.id}`;
    if (parsed.data.dryRun) {
      enqueued.push({ dryRun: true, key });
      continue;
    }
    enqueued.push(
      await enqueueNotification({
        userId: user.id,
        channel: "EMAIL",
        eventType: "LANDLORD_STATEMENT_MONTH_END",
        idempotencyKey: key,
        relatedEntityType: "MonthEnd",
        relatedEntityId: periodLabel,
        payload: { periodLabel },
      }),
    );
  }

  await enqueueBullJob("statements", "month-end-scan", {
    periodLabel,
    count: enqueued.length,
  });

  return { asOf, periodLabel, count: enqueued.length, results: enqueued };
}

/** Process pending emergency escalations into notifications + acknowledge. */
export async function processMaintenanceEscalations() {
  const prisma = getPrisma();
  const pending = await prisma.maintenanceEscalation.findMany({
    where: { acknowledgedAt: null, kind: "EMERGENCY" },
    include: {
      ticket: {
        include: { property: { select: { name: true } } },
      },
    },
    take: 100,
    orderBy: { createdAt: "asc" },
  });

  const results = [];
  for (const escalation of pending) {
    const notified = await notifyMaintenanceEmergency({
      ticketId: escalation.ticketId,
      title: escalation.ticket.title,
      propertyName: escalation.ticket.property.name,
      reportedByUserId: escalation.ticket.reportedByUserId,
    });
    await prisma.maintenanceEscalation.update({
      where: { id: escalation.id },
      data: { acknowledgedAt: new Date() },
    });
    results.push({ escalationId: escalation.id, notifications: notified.length });
  }
  return { count: results.length, results };
}
