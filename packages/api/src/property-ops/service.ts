import { hasPermission, type SessionPayload } from "@rizdom/auth";
import { getPrisma, withRlsContext } from "@rizdom/database";
import { ForbiddenError } from "../errors";

function requirePropertyRead(actor: SessionPayload) {
  if (
    !hasPermission(actor.roles, "properties.read") &&
    !hasPermission(actor.roles, "portal.admin") &&
    !hasPermission(actor.roles, "portal.landlord") &&
    !hasPermission(actor.roles, "portal.tenant")
  ) {
    throw new ForbiddenError();
  }
}

export async function listInspectionsForActor(actor: SessionPayload) {
  requirePropertyRead(actor);
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const isAdmin =
      hasPermission(actor.roles, "portal.admin") || hasPermission(actor.roles, "properties.read");
    const isLandlord = hasPermission(actor.roles, "portal.landlord");
    const isTenant = hasPermission(actor.roles, "portal.tenant");

    return tx.inspection.findMany({
      where: {
        deletedAt: null,
        ...(isAdmin
          ? {}
          : isLandlord
            ? {
                property: {
                  ownerships: { some: { landlord: { userId: actor.userId }, deletedAt: null } },
                },
              }
            : isTenant
              ? {
                  tenancy: {
                    tenants: { some: { tenant: { userId: actor.userId } } },
                  },
                }
              : { id: "00000000-0000-0000-0000-000000000000" }),
      },
      include: {
        items: { orderBy: { sortOrder: "asc" } },
        property: { select: { id: true, name: true, city: true } },
      },
      orderBy: [{ scheduledAt: "desc" }, { createdAt: "desc" }],
      take: 50,
    });
  });
}

export async function listUtilityMetersForActor(actor: SessionPayload) {
  requirePropertyRead(actor);
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const isAdmin =
      hasPermission(actor.roles, "portal.admin") || hasPermission(actor.roles, "properties.read");
    const isLandlord = hasPermission(actor.roles, "portal.landlord");

    return tx.utilityMeter.findMany({
      where: {
        deletedAt: null,
        ...(isAdmin
          ? {}
          : isLandlord
            ? {
                property: {
                  ownerships: { some: { landlord: { userId: actor.userId }, deletedAt: null } },
                },
              }
            : {
                property: {
                  tenancies: {
                    some: {
                      tenants: { some: { tenant: { userId: actor.userId } } },
                    },
                  },
                },
              }),
      },
      include: {
        property: { select: { id: true, name: true, city: true } },
        readings: { orderBy: { readAt: "desc" }, take: 3 },
      },
      orderBy: [{ propertyId: "asc" }, { kind: "asc" }],
      take: 50,
    });
  });
}

export async function listDepositEventsForActor(actor: SessionPayload) {
  requirePropertyRead(actor);
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const isAdmin =
      hasPermission(actor.roles, "portal.admin") || hasPermission(actor.roles, "finance.read");
    const isLandlord = hasPermission(actor.roles, "portal.landlord");
    const isTenant = hasPermission(actor.roles, "portal.tenant");

    return tx.depositLedgerEvent.findMany({
      where: {
        ...(isAdmin
          ? {}
          : isLandlord
            ? {
                tenancy: {
                  property: {
                    ownerships: { some: { landlord: { userId: actor.userId }, deletedAt: null } },
                  },
                },
              }
            : isTenant
              ? {
                  tenancy: {
                    tenants: { some: { tenant: { userId: actor.userId } } },
                  },
                }
              : { id: "00000000-0000-0000-0000-000000000000" }),
      },
      include: {
        tenancy: {
          select: {
            id: true,
            depositAmountMinor: true,
            currency: true,
            property: { select: { name: true, city: true } },
          },
        },
      },
      orderBy: { occurredAt: "desc" },
      take: 50,
    });
  });
}
