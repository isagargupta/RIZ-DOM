import type { PrismaClient } from "@prisma/client";
import type { PropertyAccessRecord } from "@rizdom/types";

export async function loadPropertyAccess(
  prisma: PrismaClient,
  propertyId: string,
): Promise<PropertyAccessRecord | null> {
  const property = await prisma.property.findFirst({
    where: { id: propertyId, deletedAt: null },
    include: {
      ownerships: {
        where: { deletedAt: null },
        include: { landlord: true },
      },
      management: {
        where: { endsAt: null },
      },
      tenancies: {
        where: { deletedAt: null, status: { in: ["ACTIVE", "NOTICE_GIVEN", "PENDING_ACTIVATION"] } },
        include: { tenants: { include: { tenant: true } } },
      },
      tickets: {
        include: {
          jobs: { include: { contractor: true } },
        },
      },
    },
  });

  if (!property) return null;

  const ownerUserIds = property.ownerships.map((row) => row.landlord.userId);
  const managerUserIds = property.management.map((row) => row.managerUserId);
  const tenantUserIds = property.tenancies.flatMap((tenancy) =>
    tenancy.tenants.map((member) => member.tenant.userId),
  );
  const contractorUserIds = property.tickets.flatMap((ticket) =>
    ticket.jobs.map((job) => job.contractor.userId),
  );

  return {
    propertyId: property.id,
    ownerUserIds: [...new Set(ownerUserIds)],
    managerUserIds: [...new Set(managerUserIds)],
    tenantUserIds: [...new Set(tenantUserIds)],
    contractorUserIds: [...new Set(contractorUserIds)],
  };
}
