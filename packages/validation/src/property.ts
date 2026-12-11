import { z } from "zod";

const propertyLocationFields = {
  city: z.string().trim().min(1).max(120),
  country: z
    .string()
    .trim()
    .length(2)
    .regex(/^[A-Z]{2}$/),
  timezone: z.string().trim().min(1).max(64),
};

const uuid = z.uuid();

export const propertyAvailabilitySchema = z.enum([
  "DRAFT",
  "ONBOARDING",
  "AVAILABLE",
  "MARKETING",
  "RESERVED",
  "OCCUPIED",
  "MAINTENANCE_HOLD",
  "OFF_MARKET",
  "ARCHIVED",
]);

export const managementStatusSchema = z.enum([
  "PROSPECT",
  "ONBOARDING",
  "ACTIVE",
  "PAUSED",
  "ENDED",
]);

export const documentKindSchema = z.enum([
  "LEASE",
  "IDENTITY",
  "STATEMENT",
  "INVOICE",
  "INSPECTION",
  "OTHER",
]);

export const registerPropertySchema = z.object({
  name: z.string().trim().min(2).max(160),
  addressLine1: z.string().trim().min(2).max(200),
  addressLine2: z.string().trim().max(200).optional(),
  postalCode: z.string().trim().max(20).optional(),
  availability: propertyAvailabilitySchema.default("DRAFT"),
  managementStatus: managementStatusSchema.default("PROSPECT"),
  ...propertyLocationFields,
});

export const updatePropertyAvailabilitySchema = z.object({
  propertyId: uuid,
  availability: propertyAvailabilitySchema,
});

export const updateManagementStatusSchema = z.object({
  propertyId: uuid,
  managementStatus: managementStatusSchema,
});

export const onboardLandlordSchema = z.object({
  email: z.email().max(320),
  displayName: z.string().trim().min(2).max(120),
  legalName: z.string().trim().min(2).max(160),
  taxId: z.string().trim().max(40).optional(),
  locale: z.enum(["pl", "en"]).default("pl"),
});

export const createOwnershipSchema = z.object({
  propertyId: uuid,
  landlordProfileId: uuid,
  shareBasisPoints: z.number().int().min(1).max(10000),
  isPrimary: z.boolean().default(false),
  startsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endsOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export const assignManagerSchema = z.object({
  propertyId: uuid,
  managerUserId: uuid,
  agreementRef: z.string().trim().max(120).optional(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime().optional(),
});

export const registerDocumentSchema = z.object({
  propertyId: uuid,
  kind: documentKindSchema.default("OTHER"),
  title: z.string().trim().min(2).max(200),
  /** Storage object key only. Phase 2 does not upload file bytes. */
  storageKey: z.string().trim().min(3).max(500),
});

export type RegisterPropertyInput = z.infer<typeof registerPropertySchema>;
export type OnboardLandlordInput = z.infer<typeof onboardLandlordSchema>;
export type CreateOwnershipInput = z.infer<typeof createOwnershipSchema>;
export type AssignManagerInput = z.infer<typeof assignManagerSchema>;
export type RegisterDocumentInput = z.infer<typeof registerDocumentSchema>;
