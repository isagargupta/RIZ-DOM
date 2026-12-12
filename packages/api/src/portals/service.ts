import { hasPermission, type SessionPayload } from "@rizdom/auth";
import { getPrisma, withRlsContext } from "@rizdom/database";
import { createLogger } from "@rizdom/logger";
import {
  createAnnouncementSchema,
  createPortalMessageSchema,
  onboardTenantSchema,
} from "@rizdom/validation";
import { ForbiddenError, NotFoundError, ValidationError } from "../errors";

const log = createLogger({ service: "portals" });

async function ownedPropertyIds(tx: ReturnType<typeof getPrisma>, userId: string) {
  const rows = await tx.propertyOwnership.findMany({
    where: { deletedAt: null, landlord: { userId, deletedAt: null } },
    select: { propertyId: true },
  });
  return [...new Set(rows.map((row) => row.propertyId))];
}

async function tenantPropertyIds(tx: ReturnType<typeof getPrisma>, userId: string) {
  const rows = await tx.tenancyTenant.findMany({
    where: {
      tenant: { userId, deletedAt: null },
      tenancy: { deletedAt: null },
    },
    select: { tenancy: { select: { propertyId: true, id: true } } },
  });
  return {
    propertyIds: [...new Set(rows.map((row) => row.tenancy.propertyId))],
    tenancyIds: [...new Set(rows.map((row) => row.tenancy.id))],
  };
}

export async function ensureTenantProfile(actor: SessionPayload, input: unknown = {}) {
  if (!actor.roles.includes("TENANT") && !hasPermission(actor.roles, "portal.admin")) {
    throw new ForbiddenError();
  }
  const parsed = onboardTenantSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Tenant onboarding payload is invalid.");

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    if (parsed.data.displayName) {
      await tx.user.update({
        where: { id: actor.userId },
        data: { displayName: parsed.data.displayName },
      });
    }
    const profile = await tx.tenantProfile.upsert({
      where: { userId: actor.userId },
      update: { deletedAt: null },
      create: { userId: actor.userId },
    });
    log.info("tenant profile ensured", { userId: actor.userId, profileId: profile.id });
    return profile;
  });
}

export async function listTenanciesForTenant(actor: SessionPayload) {
  if (!actor.roles.includes("TENANT")) throw new ForbiddenError();
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    await tx.tenantProfile.upsert({
      where: { userId: actor.userId },
      update: { deletedAt: null },
      create: { userId: actor.userId },
    });
    return tx.tenancy.findMany({
      where: {
        deletedAt: null,
        tenants: { some: { tenant: { userId: actor.userId } } },
      },
      include: {
        property: true,
        unit: true,
        tenants: { include: { tenant: { include: { user: true } } } },
      },
      orderBy: { updatedAt: "desc" },
    });
  });
}

export async function listDocumentsForPortalActor(actor: SessionPayload) {
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    if (actor.roles.includes("LANDLORD")) {
      const propertyIds = await ownedPropertyIds(tx, actor.userId);
      return tx.document.findMany({
        where: { deletedAt: null, propertyId: { in: propertyIds } },
        include: { property: true },
        orderBy: { createdAt: "desc" },
      });
    }
    if (actor.roles.includes("TENANT")) {
      const { propertyIds } = await tenantPropertyIds(tx, actor.userId);
      return tx.document.findMany({
        where: { deletedAt: null, propertyId: { in: propertyIds } },
        include: { property: true },
        orderBy: { createdAt: "desc" },
      });
    }
    if (hasPermission(actor.roles, "documents.read")) {
      return tx.document.findMany({
        where: { deletedAt: null },
        include: { property: true },
        orderBy: { createdAt: "desc" },
      });
    }
    throw new ForbiddenError();
  });
}

export async function listAnnouncementsForActor(actor: SessionPayload) {
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    let propertyIds: string[] = [];
    if (actor.roles.includes("LANDLORD")) {
      propertyIds = await ownedPropertyIds(tx, actor.userId);
    } else if (actor.roles.includes("TENANT")) {
      propertyIds = (await tenantPropertyIds(tx, actor.userId)).propertyIds;
    } else if (!hasPermission(actor.roles, "portal.admin")) {
      throw new ForbiddenError();
    }

    const roleAudience = actor.roles.includes("LANDLORD")
      ? (["ALL_PORTALS", "LANDLORDS"] as const)
      : actor.roles.includes("TENANT")
        ? (["ALL_PORTALS", "TENANTS"] as const)
        : (["ALL_PORTALS", "LANDLORDS", "TENANTS"] as const);

    const isStaff = hasPermission(actor.roles, "portal.admin");
    return tx.announcement.findMany({
      where: {
        deletedAt: null,
        publishedAt: { not: null },
        ...(isStaff
          ? {}
          : {
              OR: [
                { audience: { in: [...roleAudience] } },
                ...(propertyIds.length > 0
                  ? [{ audience: "PROPERTY" as const, propertyId: { in: propertyIds } }]
                  : []),
              ],
            }),
      },
      include: { property: true },
      orderBy: { publishedAt: "desc" },
    });
  });
}

export async function createAnnouncement(actor: SessionPayload, input: unknown) {
  if (!hasPermission(actor.roles, "portal.admin") && !hasPermission(actor.roles, "support.write")) {
    throw new ForbiddenError();
  }
  const parsed = createAnnouncementSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Announcement payload is invalid.");
  if (parsed.data.audience === "PROPERTY" && !parsed.data.propertyId) {
    throw new ValidationError("Property audience requires propertyId.");
  }

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    const announcement = await tx.announcement.create({
      data: {
        title: parsed.data.title,
        body: parsed.data.body,
        audience: parsed.data.audience,
        propertyId: parsed.data.propertyId,
        authorId: actor.userId,
        publishedAt: parsed.data.publish === false ? null : new Date(),
      },
      include: { property: true },
    });
    log.info("announcement created", { announcementId: announcement.id, actorId: actor.userId });
    return announcement;
  });
}

export async function listPortalMessagesForActor(actor: SessionPayload) {
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    if (hasPermission(actor.roles, "support.read") || hasPermission(actor.roles, "portal.admin")) {
      return tx.portalMessage.findMany({
        where: { deletedAt: null, parentId: null },
        include: {
          author: true,
          property: true,
          tenancy: true,
          replies: { where: { deletedAt: null }, orderBy: { createdAt: "asc" }, include: { author: true } },
        },
        orderBy: { createdAt: "desc" },
      });
    }

    if (actor.roles.includes("LANDLORD")) {
      const propertyIds = await ownedPropertyIds(tx, actor.userId);
      return tx.portalMessage.findMany({
        where: {
          deletedAt: null,
          parentId: null,
          OR: [{ authorUserId: actor.userId }, { propertyId: { in: propertyIds } }],
        },
        include: {
          author: true,
          property: true,
          tenancy: true,
          replies: { where: { deletedAt: null }, orderBy: { createdAt: "asc" }, include: { author: true } },
        },
        orderBy: { createdAt: "desc" },
      });
    }

    if (actor.roles.includes("TENANT")) {
      const { tenancyIds, propertyIds } = await tenantPropertyIds(tx, actor.userId);
      return tx.portalMessage.findMany({
        where: {
          deletedAt: null,
          parentId: null,
          OR: [
            { authorUserId: actor.userId },
            { tenancyId: { in: tenancyIds } },
            { propertyId: { in: propertyIds } },
          ],
        },
        include: {
          author: true,
          property: true,
          tenancy: true,
          replies: { where: { deletedAt: null }, orderBy: { createdAt: "asc" }, include: { author: true } },
        },
        orderBy: { createdAt: "desc" },
      });
    }

    throw new ForbiddenError();
  });
}

export async function createPortalMessage(actor: SessionPayload, input: unknown) {
  const parsed = createPortalMessageSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Message payload is invalid.");

  const isStaff =
    hasPermission(actor.roles, "support.write") || hasPermission(actor.roles, "portal.admin");
  const authorKind = isStaff
    ? "STAFF"
    : actor.roles.includes("LANDLORD")
      ? "LANDLORD"
      : actor.roles.includes("TENANT")
        ? "TENANT"
        : null;
  if (!authorKind) throw new ForbiddenError();

  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) => {
    if (parsed.data.parentId) {
      const parent = await tx.portalMessage.findFirst({
        where: { id: parsed.data.parentId, deletedAt: null },
      });
      if (!parent) throw new NotFoundError("Parent message not found.");
    }

    if (actor.roles.includes("LANDLORD") && parsed.data.propertyId) {
      const owned = await ownedPropertyIds(tx, actor.userId);
      if (!owned.includes(parsed.data.propertyId)) throw new ForbiddenError();
    }

    if (actor.roles.includes("TENANT")) {
      const { tenancyIds, propertyIds } = await tenantPropertyIds(tx, actor.userId);
      if (parsed.data.tenancyId && !tenancyIds.includes(parsed.data.tenancyId)) {
        throw new ForbiddenError();
      }
      if (parsed.data.propertyId && !propertyIds.includes(parsed.data.propertyId)) {
        throw new ForbiddenError();
      }
    }

    const message = await tx.portalMessage.create({
      data: {
        authorUserId: actor.userId,
        authorKind,
        subject: parsed.data.subject,
        body: parsed.data.body,
        propertyId: parsed.data.propertyId,
        tenancyId: parsed.data.tenancyId,
        parentId: parsed.data.parentId,
      },
      include: { author: true, property: true, tenancy: true },
    });
    log.info("portal message created", { messageId: message.id, authorKind });
    return message;
  });
}

export async function listAnnouncementsForStaff(actor: SessionPayload) {
  if (!hasPermission(actor.roles, "portal.admin") && !hasPermission(actor.roles, "support.read")) {
    throw new ForbiddenError();
  }
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) =>
    tx.announcement.findMany({
      where: { deletedAt: null },
      include: { property: true, author: true },
      orderBy: { createdAt: "desc" },
    }),
  );
}
