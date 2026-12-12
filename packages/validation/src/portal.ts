import { z } from "zod";

const uuid = z.uuid();

export const announcementAudienceSchema = z.enum([
  "ALL_PORTALS",
  "LANDLORDS",
  "TENANTS",
  "PROPERTY",
]);

export const createAnnouncementSchema = z.object({
  title: z.string().trim().min(2).max(160),
  body: z.string().trim().min(10).max(8000),
  audience: announcementAudienceSchema.default("ALL_PORTALS"),
  propertyId: uuid.optional(),
  publish: z.boolean().optional(),
});

export const createPortalMessageSchema = z.object({
  subject: z.string().trim().min(2).max(160),
  body: z.string().trim().min(5).max(8000),
  propertyId: uuid.optional(),
  tenancyId: uuid.optional(),
  parentId: uuid.optional(),
});

export const onboardTenantSchema = z.object({
  displayName: z.string().trim().min(2).max(120).optional(),
});

export type CreateAnnouncementInput = z.infer<typeof createAnnouncementSchema>;
export type CreatePortalMessageInput = z.infer<typeof createPortalMessageSchema>;
