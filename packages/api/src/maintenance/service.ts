import {
  canAccessAssignedJob,
  hasPermission,
  type SessionPayload,
} from "@rizdom/auth";
import type { SessionActor } from "@rizdom/types";
import { loadServerEnv } from "@rizdom/config";
import { getPrisma, withRlsContext } from "@rizdom/database";
import { createLogger } from "@rizdom/logger";
import {
  assignContractorSchema,
  cancelTicketSchema,
  createTicketSchema,
  decideQuotationSchema,
  escalateTicketSchema,
  markRepairDoneSchema,
  startJobSchema,
  submitQuotationSchema,
  tenantConfirmSchema,
  triageTicketSchema,
  updateJobScheduleSchema,
} from "@rizdom/validation";
import { ForbiddenError, NotFoundError, ValidationError } from "../errors";
import { enqueueBullJob } from "../notifications/queue";
import { notifyMaintenanceEmergency } from "../notifications/service";

const log = createLogger({ service: "maintenance" });

type Tx = Parameters<Parameters<typeof withRlsContext>[2]>[0];

const ticketInclude = {
  property: { select: { id: true, name: true, city: true } },
  tenancy: { select: { id: true, status: true } },
  reportedBy: { select: { id: true, displayName: true, email: true } },
  jobs: {
    include: {
      contractor: {
        select: {
          id: true,
          companyName: true,
          trade: true,
          userId: true,
          user: { select: { displayName: true, email: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" as const },
  },
  timeline: { orderBy: { createdAt: "asc" as const } },
  escalations: { orderBy: { createdAt: "desc" as const } },
} as const;

function assertStaffRead(actor: SessionPayload) {
  if (!hasPermission(actor.roles, "maintenance.read")) throw new ForbiddenError();
}

function assertStaffWrite(actor: SessionPayload) {
  if (!hasPermission(actor.roles, "maintenance.write")) throw new ForbiddenError();
}

function assertStaffAssign(actor: SessionPayload) {
  if (!hasPermission(actor.roles, "maintenance.assign")) throw new ForbiddenError();
}

function isStaff(actor: SessionPayload) {
  return (
    hasPermission(actor.roles, "maintenance.assign") ||
    (hasPermission(actor.roles, "maintenance.write") &&
      hasPermission(actor.roles, "portal.admin")) ||
    actor.roles.includes("SUPER_ADMIN") ||
    actor.roles.includes("ADMIN") ||
    actor.roles.includes("PROPERTY_MANAGER") ||
    actor.roles.includes("OPERATIONS_MANAGER") ||
    actor.roles.includes("CUSTOMER_SUPPORT")
  );
}

async function appendTimeline(
  tx: Tx,
  ticketId: string,
  actorUserId: string | null,
  kind: string,
  message: string,
) {
  return tx.maintenanceTimelineEvent.create({
    data: { ticketId, actorUserId, kind, message },
  });
}

/**
 * Escalation is always persisted. Queue hand-off is best-effort:
 * when REDIS_URL is set we stamp a deterministic pending ref for the worker to claim;
 * we do not pretend SMS/email delivery succeeded.
 */
async function stampEscalationQueueRef(escalationId: string, ticketId: string): Promise<string | null> {
  const env = loadServerEnv();
  if (!env.REDIS_URL) {
    log.warn("REDIS_URL missing; escalation recorded without queue ref", { escalationId, ticketId });
    return null;
  }
  const jobId = await enqueueBullJob("maintenance-escalation", "escalate", {
    escalationId,
    ticketId,
  });
  const ref = jobId ?? `pending:${escalationId}`;
  log.info("maintenance escalation ready for worker claim", { escalationId, ticketId, ref });
  return ref;
}

async function notifyEmergencySafe(ticket: {
  id: string;
  title: string;
  reportedByUserId: string | null;
  property?: { name: string } | null;
}) {
  try {
    await notifyMaintenanceEmergency({
      ticketId: ticket.id,
      title: ticket.title,
      propertyName: ticket.property?.name ?? "property",
      reportedByUserId: ticket.reportedByUserId,
    });
  } catch (error) {
    log.warn("emergency notification enqueue failed", {
      ticketId: ticket.id,
      message: error instanceof Error ? error.message : "unknown",
    });
  }
}

async function createEscalation(
  tx: Tx,
  ticketId: string,
  actorUserId: string | null,
  kind: "EMERGENCY" | "OVERDUE" | "MANUAL",
  reason: string,
) {
  const escalation = await tx.maintenanceEscalation.create({
    data: {
      ticketId,
      kind,
      reason,
      createdByUserId: actorUserId,
    },
  });
  await tx.maintenanceTicket.update({
    where: { id: ticketId },
    data: { escalatedAt: new Date() },
  });
  await appendTimeline(tx, ticketId, actorUserId, "escalation", `Escalation (${kind}): ${reason}`);
  return escalation;
}

async function tenantCanAccessTicket(tx: Tx, userId: string, ticketId: string) {
  return tx.maintenanceTicket.findFirst({
    where: {
      id: ticketId,
      deletedAt: null,
      OR: [
        { reportedByUserId: userId },
        {
          tenancy: {
            deletedAt: null,
            tenants: { some: { tenant: { userId, deletedAt: null } } },
          },
        },
      ],
    },
  });
}

async function landlordCanAccessTicket(tx: Tx, userId: string, ticketId: string) {
  return tx.maintenanceTicket.findFirst({
    where: {
      id: ticketId,
      deletedAt: null,
      property: {
        deletedAt: null,
        ownerships: {
          some: {
            deletedAt: null,
            landlord: { userId, deletedAt: null },
          },
        },
      },
    },
  });
}

async function loadJobForContractor(tx: Tx, jobId: string, contractorUserId: string) {
  const job = await tx.maintenanceJob.findFirst({
    where: { id: jobId },
    include: {
      contractor: true,
      ticket: { include: ticketInclude },
    },
  });
  if (!job) throw new NotFoundError("Job not found.");
  if (job.contractor.userId !== contractorUserId) {
    throw new ForbiddenError();
  }
  return job;
}

export async function listContractorsForAssign(actor: SessionPayload) {
  assertStaffAssign(actor);
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) =>
    tx.contractorProfile.findMany({
      where: { deletedAt: null },
      include: { user: { select: { id: true, displayName: true, email: true } } },
      orderBy: { companyName: "asc" },
    }),
  );
}

export async function listTicketsForStaff(actor: SessionPayload) {
  assertStaffRead(actor);
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) =>
    tx.maintenanceTicket.findMany({
      where: { deletedAt: null },
      include: ticketInclude,
      orderBy: [{ priority: "desc" }, { updatedAt: "desc" }],
      take: 200,
    }),
  );
}

export async function listTicketsForTenant(actor: SessionPayload) {
  if (!hasPermission(actor.roles, "maintenance.read")) throw new ForbiddenError();
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) =>
    tx.maintenanceTicket.findMany({
      where: {
        deletedAt: null,
        OR: [
          { reportedByUserId: actor.userId },
          {
            tenancy: {
              deletedAt: null,
              tenants: { some: { tenant: { userId: actor.userId, deletedAt: null } } },
            },
          },
        ],
      },
      include: ticketInclude,
      orderBy: { updatedAt: "desc" },
      take: 100,
    }),
  );
}

export async function listTicketsForLandlord(actor: SessionPayload) {
  if (!hasPermission(actor.roles, "maintenance.read")) throw new ForbiddenError();
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) =>
    tx.maintenanceTicket.findMany({
      where: {
        deletedAt: null,
        property: {
          deletedAt: null,
          ownerships: {
            some: {
              deletedAt: null,
              landlord: { userId: actor.userId, deletedAt: null },
            },
          },
        },
      },
      include: ticketInclude,
      orderBy: { updatedAt: "desc" },
      take: 100,
    }),
  );
}

export async function listAssignedJobsForContractor(actor: SessionPayload) {
  if (!hasPermission(actor.roles, "jobs.read_assigned")) throw new ForbiddenError();
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const profile = await tx.contractorProfile.findFirst({
      where: { userId: actor.userId, deletedAt: null },
    });
    if (!profile) return [];
    return tx.maintenanceJob.findMany({
      where: { contractorProfileId: profile.id },
      include: {
        contractor: {
          select: {
            id: true,
            companyName: true,
            trade: true,
            userId: true,
            user: { select: { displayName: true, email: true } },
          },
        },
        ticket: { include: ticketInclude },
      },
      orderBy: [{ scheduledAt: "asc" }, { createdAt: "desc" }],
      take: 100,
    });
  });
}

export async function listTenantReportContext(actor: SessionPayload) {
  if (!hasPermission(actor.roles, "maintenance.write")) throw new ForbiddenError();
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) =>
    tx.tenancy.findMany({
      where: {
        deletedAt: null,
        status: { in: ["ACTIVE", "NOTICE_GIVEN"] },
        tenants: { some: { tenant: { userId: actor.userId, deletedAt: null } } },
      },
      include: {
        property: { select: { id: true, name: true, city: true } },
      },
      orderBy: { startsOn: "desc" },
    }),
  );
}

export async function createTicket(actor: SessionPayload, input: unknown) {
  const parsed = createTicketSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Ticket payload is invalid.");

  const staff = isStaff(actor);
  if (!staff && !hasPermission(actor.roles, "maintenance.write")) {
    throw new ForbiddenError();
  }

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const property = await tx.property.findFirst({
      where: { id: parsed.data.propertyId, deletedAt: null },
    });
    if (!property) throw new NotFoundError("Property not found.");

    let tenancyId = parsed.data.tenancyId;
    if (!staff) {
      const tenancy = await tx.tenancy.findFirst({
        where: {
          propertyId: property.id,
          deletedAt: null,
          tenants: { some: { tenant: { userId: actor.userId, deletedAt: null } } },
        },
      });
      if (!tenancy) throw new ForbiddenError();
      if (tenancyId && tenancyId !== tenancy.id) {
        throw new ForbiddenError();
      }
      tenancyId = tenancy.id;
    } else if (tenancyId) {
      const tenancy = await tx.tenancy.findFirst({
        where: { id: tenancyId, propertyId: property.id, deletedAt: null },
      });
      if (!tenancy) throw new ValidationError("Tenancy does not belong to this property.");
    }

    const ticket = await tx.maintenanceTicket.create({
      data: {
        propertyId: parsed.data.propertyId,
        tenancyId,
        reportedByUserId: actor.userId,
        title: parsed.data.title,
        description: parsed.data.description,
        category: parsed.data.category,
        priority: parsed.data.priority,
        status: "OPEN",
      },
    });

    await appendTimeline(
      tx,
      ticket.id,
      actor.userId,
      "created",
      `Ticket opened (${parsed.data.category}, ${parsed.data.priority}).`,
    );

    if (parsed.data.priority === "EMERGENCY") {
      const escalation = await createEscalation(
        tx,
        ticket.id,
        actor.userId,
        "EMERGENCY",
        "Emergency priority on ticket create",
      );
      const queueJobId = await stampEscalationQueueRef(escalation.id, ticket.id);
      if (queueJobId) {
        await tx.maintenanceEscalation.update({
          where: { id: escalation.id },
          data: { queueJobId },
        });
      }
    }

    log.info("maintenance ticket created", {
      ticketId: ticket.id,
      priority: ticket.priority,
      category: ticket.category,
    });

    const created = await tx.maintenanceTicket.findFirstOrThrow({
      where: { id: ticket.id },
      include: ticketInclude,
    });
    if (parsed.data.priority === "EMERGENCY") {
      await notifyEmergencySafe(created);
    }
    return created;
  });
}

export async function triageTicket(actor: SessionPayload, input: unknown) {
  assertStaffWrite(actor);
  const parsed = triageTicketSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Triage payload is invalid.");

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const ticket = await tx.maintenanceTicket.findFirst({
      where: { id: parsed.data.ticketId, deletedAt: null },
    });
    if (!ticket) throw new NotFoundError("Ticket not found.");
    if (ticket.status === "COMPLETED" || ticket.status === "CANCELLED") {
      throw new ValidationError("Closed tickets cannot be triaged.");
    }

    const updated = await tx.maintenanceTicket.update({
      where: { id: ticket.id },
      data: {
        status: ticket.status === "OPEN" || ticket.status === "DRAFT" ? "TRIAGED" : ticket.status,
        priority: parsed.data.priority ?? ticket.priority,
        category: parsed.data.category ?? ticket.category,
      },
    });

    await appendTimeline(
      tx,
      ticket.id,
      actor.userId,
      "triaged",
      parsed.data.note ??
        `Triaged as ${updated.category} / ${updated.priority} (status ${updated.status}).`,
    );

    if ((parsed.data.priority ?? ticket.priority) === "EMERGENCY" && !ticket.escalatedAt) {
      const escalation = await createEscalation(
        tx,
        ticket.id,
        actor.userId,
        "EMERGENCY",
        parsed.data.note ?? "Emergency after triage",
      );
      const queueJobId = await stampEscalationQueueRef(escalation.id, ticket.id);
      if (queueJobId) {
        await tx.maintenanceEscalation.update({
          where: { id: escalation.id },
          data: { queueJobId },
        });
      }
    }

    return tx.maintenanceTicket.findFirstOrThrow({
      where: { id: ticket.id },
      include: ticketInclude,
    });
  });
}

export async function assignContractor(actor: SessionPayload, input: unknown) {
  assertStaffAssign(actor);
  const parsed = assignContractorSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Assignment payload is invalid.");

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const ticket = await tx.maintenanceTicket.findFirst({
      where: { id: parsed.data.ticketId, deletedAt: null },
    });
    if (!ticket) throw new NotFoundError("Ticket not found.");
    if (ticket.status === "COMPLETED" || ticket.status === "CANCELLED") {
      throw new ValidationError("Closed tickets cannot be assigned.");
    }

    const contractor = await tx.contractorProfile.findFirst({
      where: { id: parsed.data.contractorProfileId, deletedAt: null },
      include: { user: { select: { displayName: true } } },
    });
    if (!contractor) throw new NotFoundError("Contractor not found.");

    const job = await tx.maintenanceJob.create({
      data: {
        ticketId: ticket.id,
        contractorProfileId: contractor.id,
        scheduledAt: parsed.data.scheduledAt,
        notes: parsed.data.notes,
        quotationStatus: parsed.data.requestQuotation ? "REQUESTED" : "NONE",
      },
    });

    await tx.maintenanceTicket.update({
      where: { id: ticket.id },
      data: { status: "ASSIGNED" },
    });

    await appendTimeline(
      tx,
      ticket.id,
      actor.userId,
      "assigned",
      `Assigned to ${contractor.companyName} (${contractor.user.displayName}).`,
    );

    return tx.maintenanceJob.findFirstOrThrow({
      where: { id: job.id },
      include: {
        contractor: {
          select: {
            id: true,
            companyName: true,
            trade: true,
            userId: true,
            user: { select: { displayName: true, email: true } },
          },
        },
        ticket: { include: ticketInclude },
      },
    });
  });
}

export async function updateJobSchedule(actor: SessionPayload, input: unknown) {
  const parsed = updateJobScheduleSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Schedule payload is invalid.");

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const job = await tx.maintenanceJob.findFirst({
      where: { id: parsed.data.jobId },
      include: { contractor: true, ticket: true },
    });
    if (!job) throw new NotFoundError("Job not found.");

    const staff = hasPermission(actor.roles, "maintenance.assign");
    const contractorOk =
      hasPermission(actor.roles, "jobs.update_assigned") &&
      canAccessAssignedJob(actor, job.contractor.userId);
    if (!staff && !contractorOk) throw new ForbiddenError();

    const updated = await tx.maintenanceJob.update({
      where: { id: job.id },
      data: {
        scheduledAt: parsed.data.scheduledAt,
        notes: parsed.data.notes ?? job.notes,
      },
      include: {
        contractor: {
          select: {
            id: true,
            companyName: true,
            trade: true,
            userId: true,
            user: { select: { displayName: true, email: true } },
          },
        },
        ticket: { include: ticketInclude },
      },
    });

    await appendTimeline(
      tx,
      job.ticketId,
      actor.userId,
      "scheduled",
      parsed.data.scheduledAt
        ? `Scheduled for ${parsed.data.scheduledAt.toISOString()}.`
        : "Schedule cleared.",
    );

    return updated;
  });
}

export async function startJob(actor: SessionPayload, input: unknown) {
  const parsed = startJobSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Start job payload is invalid.");

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const job = await tx.maintenanceJob.findFirst({
      where: { id: parsed.data.jobId },
      include: { contractor: true, ticket: true },
    });
    if (!job) throw new NotFoundError("Job not found.");

    const staff = hasPermission(actor.roles, "maintenance.write");
    const contractorOk =
      hasPermission(actor.roles, "jobs.update_assigned") &&
      canAccessAssignedJob(actor, job.contractor.userId);
    if (!staff && !contractorOk) throw new ForbiddenError();
    if (job.ticket.status === "COMPLETED" || job.ticket.status === "CANCELLED") {
      throw new ValidationError("Closed tickets cannot start work.");
    }

    await tx.maintenanceTicket.update({
      where: { id: job.ticketId },
      data: { status: "IN_PROGRESS" },
    });
    if (parsed.data.notes) {
      await tx.maintenanceJob.update({
        where: { id: job.id },
        data: { notes: parsed.data.notes },
      });
    }
    await appendTimeline(
      tx,
      job.ticketId,
      actor.userId,
      "in_progress",
      parsed.data.notes ?? "Work started.",
    );

    return tx.maintenanceTicket.findFirstOrThrow({
      where: { id: job.ticketId },
      include: ticketInclude,
    });
  });
}

export async function submitQuotation(actor: SessionPayload, input: unknown) {
  const parsed = submitQuotationSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Quotation payload is invalid.");

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const job = await tx.maintenanceJob.findFirst({
      where: { id: parsed.data.jobId },
      include: { contractor: true },
    });
    if (!job) throw new NotFoundError("Job not found.");

    const staff = hasPermission(actor.roles, "maintenance.write");
    const contractorOk =
      hasPermission(actor.roles, "jobs.update_assigned") &&
      canAccessAssignedJob(actor, job.contractor.userId);
    if (!staff && !contractorOk) throw new ForbiddenError();

    const updated = await tx.maintenanceJob.update({
      where: { id: job.id },
      data: {
        quotationAmountMinor: parsed.data.amountMinor,
        quotationCurrency: parsed.data.currency,
        quotationStatus: "SUBMITTED",
        quotationNotes: parsed.data.notes,
      },
      include: {
        contractor: {
          select: {
            id: true,
            companyName: true,
            trade: true,
            userId: true,
            user: { select: { displayName: true, email: true } },
          },
        },
        ticket: { include: ticketInclude },
      },
    });

    await appendTimeline(
      tx,
      job.ticketId,
      actor.userId,
      "quotation_submitted",
      `Quotation ${(parsed.data.amountMinor / 100).toFixed(2)} ${parsed.data.currency}.`,
    );

    return updated;
  });
}

export async function decideQuotation(actor: SessionPayload, input: unknown) {
  assertStaffWrite(actor);
  const parsed = decideQuotationSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Quotation decision is invalid.");

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const job = await tx.maintenanceJob.findFirst({ where: { id: parsed.data.jobId } });
    if (!job) throw new NotFoundError("Job not found.");
    if (job.quotationStatus !== "SUBMITTED") {
      throw new ValidationError("Only submitted quotations can be decided.");
    }

    const updated = await tx.maintenanceJob.update({
      where: { id: job.id },
      data: {
        quotationStatus: parsed.data.decision,
        quotationNotes: parsed.data.notes ?? job.quotationNotes,
      },
      include: {
        contractor: {
          select: {
            id: true,
            companyName: true,
            trade: true,
            userId: true,
            user: { select: { displayName: true, email: true } },
          },
        },
        ticket: { include: ticketInclude },
      },
    });

    await appendTimeline(
      tx,
      job.ticketId,
      actor.userId,
      "quotation_decided",
      `Quotation ${parsed.data.decision.toLowerCase()}.`,
    );

    return updated;
  });
}

export async function markRepairDone(actor: SessionPayload, input: unknown) {
  const parsed = markRepairDoneSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Repair-done payload is invalid.");

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const job = await tx.maintenanceJob.findFirst({
      where: { id: parsed.data.jobId },
      include: { contractor: true, ticket: true },
    });
    if (!job) throw new NotFoundError("Job not found.");

    const staff = hasPermission(actor.roles, "maintenance.write");
    const contractorOk =
      hasPermission(actor.roles, "jobs.update_assigned") &&
      canAccessAssignedJob(actor, job.contractor.userId);
    if (!staff && !contractorOk) throw new ForbiddenError();
    if (job.ticket.status === "COMPLETED" || job.ticket.status === "CANCELLED") {
      throw new ValidationError("Closed tickets cannot be marked done.");
    }

    await tx.maintenanceJob.update({
      where: { id: job.id },
      data: {
        completedAt: new Date(),
        notes: parsed.data.notes ?? job.notes,
      },
    });
    await tx.maintenanceTicket.update({
      where: { id: job.ticketId },
      data: { status: "AWAITING_TENANT_CONFIRMATION" },
    });
    await appendTimeline(
      tx,
      job.ticketId,
      actor.userId,
      "awaiting_confirmation",
      parsed.data.notes ?? "Repair marked done — awaiting tenant confirmation.",
    );

    return tx.maintenanceTicket.findFirstOrThrow({
      where: { id: job.ticketId },
      include: ticketInclude,
    });
  });
}

export async function tenantConfirmRepair(actor: SessionPayload, input: unknown) {
  const parsed = tenantConfirmSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Confirmation payload is invalid.");

  const staff = isStaff(actor);
  if (!staff && !hasPermission(actor.roles, "maintenance.write")) {
    throw new ForbiddenError();
  }

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const ticket = staff
      ? await tx.maintenanceTicket.findFirst({
          where: { id: parsed.data.ticketId, deletedAt: null },
        })
      : await tenantCanAccessTicket(tx, actor.userId, parsed.data.ticketId);
    if (!ticket) throw new NotFoundError("Ticket not found.");
    if (ticket.status !== "AWAITING_TENANT_CONFIRMATION" && !staff) {
      throw new ValidationError("Ticket is not awaiting confirmation.");
    }

    if (parsed.data.confirmed) {
      await tx.maintenanceTicket.update({
        where: { id: ticket.id },
        data: {
          status: "COMPLETED",
          tenantConfirmedAt: new Date(),
        },
      });
      await appendTimeline(
        tx,
        ticket.id,
        actor.userId,
        "completed",
        parsed.data.notes ?? "Tenant confirmed the repair.",
      );
    } else {
      await tx.maintenanceTicket.update({
        where: { id: ticket.id },
        data: { status: "IN_PROGRESS", tenantConfirmedAt: null },
      });
      await appendTimeline(
        tx,
        ticket.id,
        actor.userId,
        "reopened",
        parsed.data.notes ?? "Tenant rejected confirmation — work continues.",
      );
    }

    return tx.maintenanceTicket.findFirstOrThrow({
      where: { id: ticket.id },
      include: ticketInclude,
    });
  });
}

export async function cancelTicket(actor: SessionPayload, input: unknown) {
  assertStaffWrite(actor);
  const parsed = cancelTicketSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Cancel payload is invalid.");

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const ticket = await tx.maintenanceTicket.findFirst({
      where: { id: parsed.data.ticketId, deletedAt: null },
    });
    if (!ticket) throw new NotFoundError("Ticket not found.");
    if (ticket.status === "COMPLETED") {
      throw new ValidationError("Completed tickets cannot be cancelled.");
    }

    await tx.maintenanceTicket.update({
      where: { id: ticket.id },
      data: { status: "CANCELLED" },
    });
    await appendTimeline(tx, ticket.id, actor.userId, "cancelled", parsed.data.reason);

    return tx.maintenanceTicket.findFirstOrThrow({
      where: { id: ticket.id },
      include: ticketInclude,
    });
  });
}

export async function escalateTicket(actor: SessionPayload, input: unknown) {
  assertStaffWrite(actor);
  const parsed = escalateTicketSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Escalation payload is invalid.");

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const ticket = await tx.maintenanceTicket.findFirst({
      where: { id: parsed.data.ticketId, deletedAt: null },
    });
    if (!ticket) throw new NotFoundError("Ticket not found.");

    if (parsed.data.kind === "EMERGENCY" && ticket.priority !== "EMERGENCY") {
      await tx.maintenanceTicket.update({
        where: { id: ticket.id },
        data: { priority: "EMERGENCY" },
      });
    }

    const escalation = await createEscalation(
      tx,
      ticket.id,
      actor.userId,
      parsed.data.kind,
      parsed.data.reason,
    );
    const queueJobId = await stampEscalationQueueRef(escalation.id, ticket.id);
    if (queueJobId) {
      await tx.maintenanceEscalation.update({
        where: { id: escalation.id },
        data: { queueJobId },
      });
    }

    const updated = await tx.maintenanceTicket.findFirstOrThrow({
      where: { id: ticket.id },
      include: ticketInclude,
    });
    if (parsed.data.kind === "EMERGENCY") {
      await notifyEmergencySafe(updated);
    }
    return updated;
  });
}

export async function getTicketForActor(actor: SessionPayload, ticketId: string) {
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    if (isStaff(actor) && hasPermission(actor.roles, "maintenance.read")) {
      const ticket = await tx.maintenanceTicket.findFirst({
        where: { id: ticketId, deletedAt: null },
        include: ticketInclude,
      });
      if (!ticket) throw new NotFoundError("Ticket not found.");
      return ticket;
    }

    if (actor.roles.includes("TENANT")) {
      const ticket = await tenantCanAccessTicket(tx, actor.userId, ticketId);
      if (!ticket) throw new NotFoundError("Ticket not found.");
      return tx.maintenanceTicket.findFirstOrThrow({
        where: { id: ticketId },
        include: ticketInclude,
      });
    }

    if (actor.roles.includes("LANDLORD")) {
      const ticket = await landlordCanAccessTicket(tx, actor.userId, ticketId);
      if (!ticket) throw new NotFoundError("Ticket not found.");
      return tx.maintenanceTicket.findFirstOrThrow({
        where: { id: ticketId },
        include: ticketInclude,
      });
    }

    if (actor.roles.includes("CONTRACTOR")) {
      const job = await tx.maintenanceJob.findFirst({
        where: {
          ticketId,
          contractor: { userId: actor.userId, deletedAt: null },
        },
      });
      if (!job) throw new ForbiddenError();
      return tx.maintenanceTicket.findFirstOrThrow({
        where: { id: ticketId },
        include: ticketInclude,
      });
    }

    throw new ForbiddenError();
  });
}

/** Used by unit tests to assert contractor isolation helper wiring. */
export function assertContractorJobAccess(
  actor: SessionActor,
  assignedContractorUserId: string,
): boolean {
  return canAccessAssignedJob(actor, assignedContractorUserId);
}

export { loadJobForContractor };
