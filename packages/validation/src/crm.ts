import { z } from "zod";

const uuid = z.uuid();

export const leadStatusSchema = z.enum([
  "NEW",
  "CONTACTED",
  "VIEWING_SCHEDULED",
  "QUALIFIED",
  "LOST",
  "CONVERTED",
]);

export const viewingStatusSchema = z.enum([
  "REQUESTED",
  "SCHEDULED",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
]);

export const listingSearchSchema = z.object({
  city: z.string().trim().min(1).max(120).optional(),
  country: z
    .string()
    .trim()
    .length(2)
    .regex(/^[A-Z]{2}$/)
    .optional(),
  minRentMinor: z.coerce.number().int().nonnegative().optional(),
  maxRentMinor: z.coerce.number().int().positive().optional(),
  bedrooms: z.coerce.number().int().min(0).max(20).optional(),
});

export const createListingSchema = z.object({
  propertyId: uuid,
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  headline: z.string().trim().min(2).max(160),
  summary: z.string().trim().min(10).max(4000),
  rentAmountMinor: z.number().int().positive(),
  currency: z.enum(["PLN", "EUR", "USD", "GBP"]).default("PLN"),
  bedrooms: z.number().int().min(0).max(20).optional(),
  publish: z.boolean().optional(),
});

export const publishListingSchema = z.object({
  listingId: uuid,
  publish: z.boolean(),
});

export const enquirySchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.email().max(320),
  message: z.string().trim().min(10).max(2000),
  city: z.string().trim().min(1).max(120).optional(),
  phone: z.string().trim().min(5).max(40).optional(),
  listingSlug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .optional(),
  requestViewing: z.boolean().optional(),
  preferredViewingAt: z.string().datetime().optional(),
});

export const updateLeadStatusSchema = z.object({
  leadId: uuid,
  status: leadStatusSchema,
});

export const scheduleViewingSchema = z.object({
  viewingId: uuid,
  scheduledAt: z.string().datetime(),
  notes: z.string().trim().max(2000).optional(),
});

export const updateViewingStatusSchema = z.object({
  viewingId: uuid,
  status: viewingStatusSchema,
  scheduledAt: z.string().datetime().optional(),
  notes: z.string().trim().max(2000).optional(),
});

export type ListingSearchInput = z.infer<typeof listingSearchSchema>;
export type CreateListingInput = z.infer<typeof createListingSchema>;
export type EnquiryInput = z.infer<typeof enquirySchema>;
export type UpdateLeadStatusInput = z.infer<typeof updateLeadStatusSchema>;
export type ScheduleViewingInput = z.infer<typeof scheduleViewingSchema>;
