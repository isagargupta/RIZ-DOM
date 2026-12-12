import {
  canAccessProperty,
  hasPermission,
  type SessionPayload,
} from "@rizdom/auth";
import { getPrisma, loadPropertyAccess, withRlsContext } from "@rizdom/database";
import { createLogger } from "@rizdom/logger";
import {
  assignManagerSchema,
  createOwnershipSchema,
  onboardLandlordSchema,
  propertyLocationFilterSchema,
  registerDocumentSchema,
  registerPropertySchema,
  updateManagementStatusSchema,
  updatePropertyAvailabilitySchema,
} from "@rizdom/validation";
import { ForbiddenError, NotFoundError, ValidationError } from "../errors";

const log = createLogger({ service: "properties" });

function requirePermission(actor: SessionPayload, permission: Parameters<typeof hasPermission>[1]) {
  if (!hasPermission(actor.roles, permission)) {
    throw new ForbiddenError();
  }
}

async function assertPropertyAccess(actor: SessionPayload, propertyId: string) {
  const prisma = getPrisma();
  const access = await loadPropertyAccess(prisma, propertyId);
  if (!access) throw new NotFoundError("Property not found.");
  if (!canAccessProperty(actor, access)) throw new ForbiddenError();
  return access;
}

export async function listPropertiesForActor(actor: SessionPayload, filterInput: unknown = {}) {
  const filter = propertyLocationFilterSchema.safeParse(filterInput);
  if (!filter.success) throw new ValidationError("Property location filter is invalid.");
  const location = {
    ...(filter.data.city ? { city: filter.data.city } : {}),
    ...(filter.data.country ? { country: filter.data.country } : {}),
  };

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const include = {
      ownerships: {
        where: { deletedAt: null },
        include: { landlord: { include: { user: true } } },
      },
      management: {
        where: { endsAt: null },
        include: { manager: true },
      },
    } as const;

    if (hasPermission(actor.roles, "portal.admin") && hasPermission(actor.roles, "properties.read")) {
      return tx.property.findMany({
        where: { deletedAt: null, ...location },
        orderBy: [{ country: "asc" }, { city: "asc" }, { updatedAt: "desc" }],
        include,
      });
    }

    if (actor.roles.includes("LANDLORD")) {
      return tx.property.findMany({
        where: {
          deletedAt: null,
          ...location,
          ownerships: {
            some: {
              deletedAt: null,
              landlord: { userId: actor.userId },
            },
          },
        },
        orderBy: [{ country: "asc" }, { city: "asc" }, { updatedAt: "desc" }],
        include,
      });
    }

    if (actor.roles.some((role) => ["PROPERTY_MANAGER", "OPERATIONS_MANAGER"].includes(role))) {
      return tx.property.findMany({
        where: {
          deletedAt: null,
          ...location,
          management: { some: { managerUserId: actor.userId, endsAt: null } },
        },
        orderBy: [{ country: "asc" }, { city: "asc" }, { updatedAt: "desc" }],
        include,
      });
    }

    throw new ForbiddenError();
  });
}

export async function registerProperty(actor: SessionPayload, input: unknown) {
  requirePermission(actor, "properties.write");
  const parsed = registerPropertySchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Property details are incomplete.");

  const prisma = getPrisma();
  const property = await withRlsContext(prisma, actor.userId, async (tx) =>
    tx.property.create({
      data: {
        name: parsed.data.name,
        addressLine1: parsed.data.addressLine1,
        addressLine2: parsed.data.addressLine2,
        postalCode: parsed.data.postalCode,
        city: parsed.data.city,
        country: parsed.data.country,
        timezone: parsed.data.timezone,
        availability: parsed.data.availability,
        managementStatus: parsed.data.managementStatus,
      },
    }),
  );

  await prisma.auditLog.create({
    data: {
      actorId: actor.userId,
      action: "property.register",
      entityType: "Property",
      entityId: property.id,
      metadata: { city: property.city, country: property.country },
    },
  });

  log.info("property registered", { propertyId: property.id, actorId: actor.userId });
  return property;
}

export async function updatePropertyAvailability(actor: SessionPayload, input: unknown) {
  requirePermission(actor, "properties.write");
  const parsed = updatePropertyAvailabilitySchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Availability update is invalid.");
  await assertPropertyAccess(actor, parsed.data.propertyId);

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) =>
    tx.property.update({
      where: { id: parsed.data.propertyId },
      data: { availability: parsed.data.availability },
    }),
  );
}

export async function updateManagementStatus(actor: SessionPayload, input: unknown) {
  requirePermission(actor, "properties.write");
  const parsed = updateManagementStatusSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Management status update is invalid.");
  await assertPropertyAccess(actor, parsed.data.propertyId);

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) =>
    tx.property.update({
      where: { id: parsed.data.propertyId },
      data: { managementStatus: parsed.data.managementStatus },
    }),
  );
}

export async function onboardLandlord(actor: SessionPayload, input: unknown) {
  requirePermission(actor, "landlords.read");
  if (!hasPermission(actor.roles, "users.manage") && !hasPermission(actor.roles, "properties.write")) {
    throw new ForbiddenError();
  }
  const parsed = onboardLandlordSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Landlord onboarding details are incomplete.");

  const prisma = getPrisma();
  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) {
    const profile = await prisma.landlordProfile.upsert({
      where: { userId: existing.id },
      update: {
        legalName: parsed.data.legalName,
        taxId: parsed.data.taxId,
        deletedAt: null,
      },
      create: {
        userId: existing.id,
        legalName: parsed.data.legalName,
        taxId: parsed.data.taxId,
      },
      include: { user: true },
    });
    await prisma.roleAssignment.upsert({
      where: { userId_role: { userId: existing.id, role: "LANDLORD" } },
      update: { revokedAt: null },
      create: { userId: existing.id, role: "LANDLORD" },
    });
    return profile;
  }

  const created = await prisma.user.create({
    data: {
      email: parsed.data.email,
      displayName: parsed.data.displayName,
      locale: parsed.data.locale,
      status: "ACTIVE",
      roles: { create: [{ role: "LANDLORD" }] },
      landlordProfile: {
        create: {
          legalName: parsed.data.legalName,
          taxId: parsed.data.taxId,
        },
      },
    },
    include: { landlordProfile: { include: { user: true } } },
  });

  log.info("landlord onboarded", { userId: created.id, actorId: actor.userId });
  return created.landlordProfile!;
}

export async function listLandlords(actor: SessionPayload) {
  requirePermission(actor, "landlords.read");
  const prisma = getPrisma();
  return prisma.landlordProfile.findMany({
    where: { deletedAt: null },
    include: { user: true },
    orderBy: { updatedAt: "desc" },
  });
}

export async function createOwnership(actor: SessionPayload, input: unknown) {
  requirePermission(actor, "ownership.write");
  const parsed = createOwnershipSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Ownership record is invalid.");
  await assertPropertyAccess(actor, parsed.data.propertyId);

  const prisma = getPrisma();
  const landlord = await prisma.landlordProfile.findFirst({
    where: { id: parsed.data.landlordProfileId, deletedAt: null },
  });
  if (!landlord) throw new NotFoundError("Landlord profile not found.");

  const ownership = await withRlsContext(prisma, actor.userId, async (tx) =>
    tx.propertyOwnership.create({
      data: {
        propertyId: parsed.data.propertyId,
        landlordProfileId: parsed.data.landlordProfileId,
        shareBasisPoints: parsed.data.shareBasisPoints,
        isPrimary: parsed.data.isPrimary,
        startsOn: new Date(parsed.data.startsOn),
        endsOn: parsed.data.endsOn ? new Date(parsed.data.endsOn) : null,
      },
      include: { landlord: { include: { user: true } }, property: true },
    }),
  );

  await prisma.auditLog.create({
    data: {
      actorId: actor.userId,
      action: "ownership.create",
      entityType: "PropertyOwnership",
      entityId: ownership.id,
      metadata: {
        propertyId: ownership.propertyId,
        landlordProfileId: ownership.landlordProfileId,
        shareBasisPoints: ownership.shareBasisPoints,
      },
    },
  });

  return ownership;
}

export async function assignManager(actor: SessionPayload, input: unknown) {
  requirePermission(actor, "properties.assign_management");
  const parsed = assignManagerSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Management assignment is invalid.");
  await assertPropertyAccess(actor, parsed.data.propertyId);

  const prisma = getPrisma();
  const manager = await prisma.user.findFirst({
    where: { id: parsed.data.managerUserId, deletedAt: null },
    include: { roles: true },
  });
  if (!manager) throw new NotFoundError("Manager user not found.");

  const assignment = await withRlsContext(prisma, actor.userId, async (tx) =>
    tx.propertyManagementAssignment.create({
      data: {
        propertyId: parsed.data.propertyId,
        managerUserId: parsed.data.managerUserId,
        agreementRef: parsed.data.agreementRef,
        startsAt: new Date(parsed.data.startsAt),
        endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null,
      },
      include: { manager: true, property: true },
    }),
  );

  await prisma.auditLog.create({
    data: {
      actorId: actor.userId,
      action: "management.assign",
      entityType: "PropertyManagementAssignment",
      entityId: assignment.id,
      metadata: {
        propertyId: assignment.propertyId,
        managerUserId: assignment.managerUserId,
      },
    },
  });

  return assignment;
}

export async function listStaffManagers(actor: SessionPayload) {
  requirePermission(actor, "properties.assign_management");
  const prisma = getPrisma();
  return prisma.user.findMany({
    where: {
      deletedAt: null,
      roles: {
        some: {
          revokedAt: null,
          role: {
            in: [
              "SUPER_ADMIN",
              "ADMIN",
              "OPERATIONS_MANAGER",
              "PROPERTY_MANAGER",
            ],
          },
        },
      },
    },
    orderBy: { displayName: "asc" },
  });
}

export async function registerDocument(actor: SessionPayload, input: unknown) {
  requirePermission(actor, "documents.write");
  const parsed = registerDocumentSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Document metadata is invalid.");
  await assertPropertyAccess(actor, parsed.data.propertyId);

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) =>
    tx.document.create({
      data: {
        propertyId: parsed.data.propertyId,
        uploadedById: actor.userId,
        kind: parsed.data.kind,
        title: parsed.data.title,
        storageKey: parsed.data.storageKey,
      },
    }),
  );
}

export async function listDocumentsForProperty(actor: SessionPayload, propertyId: string) {
  requirePermission(actor, "documents.read");
  await assertPropertyAccess(actor, propertyId);
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) =>
    tx.document.findMany({
      where: { propertyId, deletedAt: null },
      orderBy: { createdAt: "desc" },
    }),
  );
}

export async function getPropertyDetail(actor: SessionPayload, propertyId: string) {
  requirePermission(actor, "properties.read");
  await assertPropertyAccess(actor, propertyId);
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) =>
    tx.property.findFirst({
      where: { id: propertyId, deletedAt: null },
      include: {
        ownerships: {
          where: { deletedAt: null },
          include: { landlord: { include: { user: true } } },
        },
        management: {
          include: { manager: true },
          orderBy: { startsAt: "desc" },
        },
        documents: {
          where: { deletedAt: null },
          orderBy: { createdAt: "desc" },
        },
      },
    }),
  );
}
