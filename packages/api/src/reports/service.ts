import { hasPermission, type SessionPayload } from "@rizdom/auth";
import { getPrisma, withRlsContext } from "@rizdom/database";
import { createLogger } from "@rizdom/logger";
import { executiveReportQuerySchema } from "@rizdom/validation";
import { ForbiddenError, ValidationError } from "../errors";

const log = createLogger({ service: "reports" });

function assertReportsRead(actor: SessionPayload) {
  if (!hasPermission(actor.roles, "reports.read")) {
    throw new ForbiddenError();
  }
}

/**
 * Executive KPI snapshot for staff with reports.read.
 * Figures are computed live from Postgres — no fabricated cache hits.
 */
export async function getExecutiveKpiReport(actor: SessionPayload, input: unknown = {}) {
  assertReportsRead(actor);
  const parsed = executiveReportQuerySchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Executive report query is invalid.");

  const asOf = parsed.data.asOf ?? new Date();
  const locationWhere = {
    deletedAt: null as null,
    ...(parsed.data.city ? { city: parsed.data.city } : {}),
    ...(parsed.data.country ? { country: parsed.data.country } : {}),
  };

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const properties = await tx.property.findMany({
      where: locationWhere,
      select: {
        id: true,
        name: true,
        city: true,
        country: true,
        timezone: true,
        managementStatus: true,
        availability: true,
      },
    });

    const managed = properties.filter((p) => p.managementStatus === "ACTIVE");
    const propertyIds = managed.map((p) => p.id);

    const tenancies = propertyIds.length
      ? await tx.tenancy.findMany({
          where: {
            deletedAt: null,
            propertyId: { in: propertyIds },
            status: { in: ["ACTIVE", "NOTICE_GIVEN"] },
          },
          select: { id: true, propertyId: true, status: true },
        })
      : [];

    const occupiedPropertyIds = new Set(tenancies.map((t) => t.propertyId));
    const occupancyRate =
      managed.length === 0 ? 0 : occupiedPropertyIds.size / managed.length;

    const invoices = propertyIds.length
      ? await tx.rentInvoice.findMany({
          where: {
            deletedAt: null,
            propertyId: { in: propertyIds },
            status: { in: ["ISSUED", "PARTIALLY_PAID", "PAID", "OVERDUE"] },
          },
          select: {
            amountMinor: true,
            paidAmountMinor: true,
            status: true,
            currency: true,
          },
        })
      : [];

    const billedMinor = invoices.reduce((sum, row) => sum + row.amountMinor, 0);
    const collectedMinor = invoices.reduce((sum, row) => sum + row.paidAmountMinor, 0);
    const rentCollectionRate = billedMinor === 0 ? 0 : collectedMinor / billedMinor;

    const tickets = propertyIds.length
      ? await tx.maintenanceTicket.findMany({
          where: {
            deletedAt: null,
            propertyId: { in: propertyIds },
          },
          select: {
            id: true,
            status: true,
            createdAt: true,
            updatedAt: true,
            tenantConfirmedAt: true,
            priority: true,
          },
        })
      : [];

    const openTickets = tickets.filter(
      (t) => !["COMPLETED", "CANCELLED"].includes(t.status),
    ).length;
    const emergencyOpen = tickets.filter(
      (t) => t.priority === "EMERGENCY" && !["COMPLETED", "CANCELLED"].includes(t.status),
    ).length;

    const completed = tickets.filter((t) => t.status === "COMPLETED");
    const resolutionHours = completed.map((t) => {
      const end = t.tenantConfirmedAt ?? t.updatedAt;
      return (end.getTime() - t.createdAt.getTime()) / (1000 * 60 * 60);
    });
    const avgMaintenanceResolutionHours =
      resolutionHours.length === 0
        ? null
        : resolutionHours.reduce((a, b) => a + b, 0) / resolutionHours.length;

    const byCity = new Map<
      string,
      { city: string; country: string; properties: number; occupied: number }
    >();
    for (const property of managed) {
      const key = `${property.country}:${property.city}`;
      const row = byCity.get(key) ?? {
        city: property.city,
        country: property.country,
        properties: 0,
        occupied: 0,
      };
      row.properties += 1;
      if (occupiedPropertyIds.has(property.id)) row.occupied += 1;
      byCity.set(key, row);
    }

    const report = {
      asOf: asOf.toISOString(),
      filters: {
        city: parsed.data.city ?? null,
        country: parsed.data.country ?? null,
      },
      kpis: {
        propertiesUnderManagement: managed.length,
        propertiesTotal: properties.length,
        activeTenancies: tenancies.length,
        occupancyRate,
        rentBilledMinor: billedMinor,
        rentCollectedMinor: collectedMinor,
        rentCollectionRate,
        currency: "PLN" as const,
        openMaintenanceTickets: openTickets,
        emergencyOpenTickets: emergencyOpen,
        avgMaintenanceResolutionHours,
        completedMaintenanceTickets: completed.length,
      },
      byCity: [...byCity.values()].map((row) => ({
        ...row,
        occupancyRate: row.properties === 0 ? 0 : row.occupied / row.properties,
      })),
      notes: {
        caching: "none — live aggregates",
        mobile: "native apps deferred (ADR 0013)",
        ai: "AI assist not enabled (ADR 0014)",
      },
    };

    log.info("executive kpi report generated", {
      propertiesUnderManagement: report.kpis.propertiesUnderManagement,
      occupancyRate: report.kpis.occupancyRate,
      cityCount: report.byCity.length,
    });

    return report;
  });
}
