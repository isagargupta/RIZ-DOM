import { hasPermission, type SessionPayload } from "@rizdom/auth";
import { getPrisma, withRlsContext } from "@rizdom/database";
import { createLogger } from "@rizdom/logger";
import {
  createListingSchema,
  enquirySchema,
  listingSearchSchema,
  publishListingSchema,
  scheduleViewingSchema,
  updateLeadStatusSchema,
  updateViewingStatusSchema,
} from "@rizdom/validation";
import { ForbiddenError, NotFoundError, ValidationError } from "../errors";

const log = createLogger({ service: "crm" });

/** Public catalog only includes staff-published listings on marketable availability. */
const PUBLIC_AVAILABILITY = ["AVAILABLE", "MARKETING"] as const;

function requireCrmRead(actor: SessionPayload) {
  if (!hasPermission(actor.roles, "crm.read") && !hasPermission(actor.roles, "portal.admin")) {
    throw new ForbiddenError();
  }
}

function requireCrmWrite(actor: SessionPayload) {
  if (!hasPermission(actor.roles, "crm.write") && !hasPermission(actor.roles, "portal.admin")) {
    throw new ForbiddenError();
  }
}

function toPublicListing(listing: {
  id: string;
  slug: string;
  headline: string;
  summary: string;
  body: string | null;
  rentAmountMinor: number;
  currency: string;
  bedrooms: number | null;
  bathrooms: number | null;
  areaSqm: number | null;
  furnished: boolean;
  publishedAt: Date | null;
  property: {
    id: string;
    name: string;
    city: string;
    country: string;
    timezone: string;
    availability: string;
    addressLine1: string;
    description: string | null;
    yearBuilt: number | null;
    amenities?: { kind: string; label: string }[];
  };
  media?: {
    id: string;
    kind: string;
    storageKey: string;
    altText: string | null;
    sortOrder: number;
  }[];
}) {
  return {
    id: listing.id,
    slug: listing.slug,
    headline: listing.headline,
    summary: listing.summary,
    body: listing.body,
    rentAmountMinor: listing.rentAmountMinor,
    currency: listing.currency,
    bedrooms: listing.bedrooms,
    bathrooms: listing.bathrooms,
    areaSqm: listing.areaSqm,
    furnished: listing.furnished,
    publishedAt: listing.publishedAt,
    amenities: (listing.property.amenities ?? []).map((item) => ({
      kind: item.kind,
      label: item.label || null,
    })),
    media: (listing.media ?? []).map((item) => ({
      id: item.id,
      kind: item.kind,
      storageKey: item.storageKey,
      altText: item.altText,
      sortOrder: item.sortOrder,
    })),
    property: {
      id: listing.property.id,
      name: listing.property.name,
      city: listing.property.city,
      country: listing.property.country,
      timezone: listing.property.timezone,
      availability: listing.property.availability,
      addressLine1: listing.property.addressLine1,
      description: listing.property.description,
      yearBuilt: listing.property.yearBuilt,
    },
  };
}

const publicListingInclude = {
  property: { include: { amenities: true } },
  media: {
    where: { deletedAt: null },
    orderBy: { sortOrder: "asc" as const },
  },
};

export async function searchPublicListings(input: unknown = {}) {
  const parsed = listingSearchSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Listing filters are invalid.");

  const prisma = getPrisma();
  const filters = parsed.data;
  const listings = await prisma.listing.findMany({
    where: {
      deletedAt: null,
      publishedAt: { not: null },
      property: {
        deletedAt: null,
        availability: { in: [...PUBLIC_AVAILABILITY] },
        ...(filters.city ? { city: { equals: filters.city, mode: "insensitive" } } : {}),
        ...(filters.country ? { country: filters.country } : {}),
      },
      ...(filters.minRentMinor != null || filters.maxRentMinor != null
        ? {
            rentAmountMinor: {
              ...(filters.minRentMinor != null ? { gte: filters.minRentMinor } : {}),
              ...(filters.maxRentMinor != null ? { lte: filters.maxRentMinor } : {}),
            },
          }
        : {}),
      ...(filters.bedrooms != null ? { bedrooms: filters.bedrooms } : {}),
    },
    include: publicListingInclude,
    orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
  });

  return listings.map(toPublicListing);
}

export async function getPublicListingBySlug(slug: string) {
  const prisma = getPrisma();
  const listing = await prisma.listing.findFirst({
    where: {
      slug,
      deletedAt: null,
      publishedAt: { not: null },
      property: {
        deletedAt: null,
        availability: { in: [...PUBLIC_AVAILABILITY] },
      },
    },
    include: publicListingInclude,
  });
  if (!listing) throw new NotFoundError("Listing not found.");
  return toPublicListing(listing);
}

export async function createEnquiryLead(input: unknown) {
  const parsed = enquirySchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("The enquiry is incomplete.");
  const data = parsed.data;
  const prisma = getPrisma();

  let listingId: string | undefined;
  let propertyId: string | undefined;
  if (data.listingSlug) {
    const listing = await prisma.listing.findFirst({
      where: {
        slug: data.listingSlug,
        deletedAt: null,
        publishedAt: { not: null },
        property: {
          deletedAt: null,
          availability: { in: [...PUBLIC_AVAILABILITY] },
        },
      },
      include: { property: true },
    });
    if (!listing) throw new NotFoundError("Listing not found for enquiry.");
    listingId = listing.id;
    propertyId = listing.propertyId;
  }

  const lead = await prisma.lead.create({
    data: {
      listingId,
      name: data.name,
      email: data.email,
      phone: data.phone,
      message: data.message,
      preferredCity: data.city,
      source: data.listingSlug ? "LISTING_ENQUIRY" : "PUBLIC_ENQUIRY",
      status: "NEW",
      viewings: data.requestViewing
        ? {
            create: {
              listingId,
              propertyId,
              status: "REQUESTED",
              preferredAt: data.preferredViewingAt ? new Date(data.preferredViewingAt) : null,
            },
          }
        : undefined,
    },
    include: { viewings: true, listing: true },
  });

  log.info("enquiry lead created", {
    leadId: lead.id,
    listingId: lead.listingId,
    viewingRequested: Boolean(data.requestViewing),
  });

  return {
    leadId: lead.id,
    status: lead.status,
    stored: true as const,
    viewingIds: lead.viewings.map((viewing) => viewing.id),
  };
}

export async function listListingsForStaff(actor: SessionPayload) {
  requireCrmRead(actor);
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) =>
    tx.listing.findMany({
      where: { deletedAt: null },
      include: { property: true },
      orderBy: { updatedAt: "desc" },
    }),
  );
}

export async function createListingForStaff(actor: SessionPayload, input: unknown) {
  requireCrmWrite(actor);
  const parsed = createListingSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Listing details are incomplete.");
  const data = parsed.data;
  const prisma = getPrisma();

  return withRlsContext(prisma, actor.userId, async (tx) => {
    const property = await tx.property.findFirst({
      where: { id: data.propertyId, deletedAt: null },
    });
    if (!property) throw new NotFoundError("Property not found.");

    const existing = await tx.listing.findUnique({ where: { slug: data.slug } });
    if (existing && !existing.deletedAt) {
      throw new ValidationError("A listing with this slug already exists.");
    }

    const listing = await tx.listing.create({
      data: {
        propertyId: data.propertyId,
        slug: data.slug,
        headline: data.headline,
        summary: data.summary,
        rentAmountMinor: data.rentAmountMinor,
        currency: data.currency,
        bedrooms: data.bedrooms,
        publishedAt: data.publish ? new Date() : null,
      },
      include: { property: true },
    });

    log.info("listing created", {
      listingId: listing.id,
      published: Boolean(listing.publishedAt),
      actorId: actor.userId,
    });
    return listing;
  });
}

export async function setListingPublishState(actor: SessionPayload, input: unknown) {
  requireCrmWrite(actor);
  const parsed = publishListingSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Publish payload is invalid.");
  const prisma = getPrisma();

  return withRlsContext(prisma, actor.userId, async (tx) => {
    const listing = await tx.listing.findFirst({
      where: { id: parsed.data.listingId, deletedAt: null },
      include: { property: true },
    });
    if (!listing) throw new NotFoundError("Listing not found.");

    if (parsed.data.publish) {
      if (!PUBLIC_AVAILABILITY.includes(listing.property.availability as (typeof PUBLIC_AVAILABILITY)[number])) {
        throw new ValidationError(
          "Publish only when property availability is AVAILABLE or MARKETING. Listing is not a confirmed rental.",
        );
      }
    }

    const updated = await tx.listing.update({
      where: { id: listing.id },
      data: { publishedAt: parsed.data.publish ? new Date() : null },
      include: { property: true },
    });
    log.info("listing publish state changed", {
      listingId: updated.id,
      published: Boolean(updated.publishedAt),
      actorId: actor.userId,
    });
    return updated;
  });
}

export async function listLeadsForStaff(actor: SessionPayload) {
  requireCrmRead(actor);
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) =>
    tx.lead.findMany({
      where: { deletedAt: null },
      include: {
        listing: { include: { property: true } },
        viewings: { where: { deletedAt: null }, orderBy: { createdAt: "desc" } },
      },
      orderBy: { createdAt: "desc" },
    }),
  );
}

export async function updateLeadStatus(actor: SessionPayload, input: unknown) {
  requireCrmWrite(actor);
  const parsed = updateLeadStatusSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Lead status update is invalid.");
  const prisma = getPrisma();

  return withRlsContext(prisma, actor.userId, async (tx) => {
    const lead = await tx.lead.findFirst({
      where: { id: parsed.data.leadId, deletedAt: null },
    });
    if (!lead) throw new NotFoundError("Lead not found.");
    return tx.lead.update({
      where: { id: lead.id },
      data: { status: parsed.data.status },
      include: {
        listing: true,
        viewings: { where: { deletedAt: null } },
      },
    });
  });
}

export async function listViewingsForStaff(actor: SessionPayload) {
  requireCrmRead(actor);
  const prisma = getPrisma();
  return withRlsContext(prisma, actor.userId, async (tx) =>
    tx.viewingAppointment.findMany({
      where: { deletedAt: null },
      include: {
        lead: true,
        listing: { include: { property: true } },
      },
      orderBy: [{ scheduledAt: "asc" }, { createdAt: "desc" }],
    }),
  );
}

export async function scheduleViewing(actor: SessionPayload, input: unknown) {
  requireCrmWrite(actor);
  const parsed = scheduleViewingSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Viewing schedule payload is invalid.");
  const prisma = getPrisma();

  return withRlsContext(prisma, actor.userId, async (tx) => {
    const viewing = await tx.viewingAppointment.findFirst({
      where: { id: parsed.data.viewingId, deletedAt: null },
    });
    if (!viewing) throw new NotFoundError("Viewing not found.");

    const updated = await tx.viewingAppointment.update({
      where: { id: viewing.id },
      data: {
        scheduledAt: new Date(parsed.data.scheduledAt),
        status: "SCHEDULED",
        notes: parsed.data.notes,
      },
      include: { lead: true, listing: true },
    });

    await tx.lead.update({
      where: { id: updated.leadId },
      data: { status: "VIEWING_SCHEDULED" },
    });

    return updated;
  });
}

export async function updateViewingStatus(actor: SessionPayload, input: unknown) {
  requireCrmWrite(actor);
  const parsed = updateViewingStatusSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Viewing status update is invalid.");
  const prisma = getPrisma();

  return withRlsContext(prisma, actor.userId, async (tx) => {
    const viewing = await tx.viewingAppointment.findFirst({
      where: { id: parsed.data.viewingId, deletedAt: null },
    });
    if (!viewing) throw new NotFoundError("Viewing not found.");

    return tx.viewingAppointment.update({
      where: { id: viewing.id },
      data: {
        status: parsed.data.status,
        scheduledAt: parsed.data.scheduledAt
          ? new Date(parsed.data.scheduledAt)
          : viewing.scheduledAt,
        notes: parsed.data.notes ?? viewing.notes,
      },
      include: { lead: true, listing: true },
    });
  });
}
