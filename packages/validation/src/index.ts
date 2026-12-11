import { CURRENCIES, ROLES } from "@rizdom/types";
import { z } from "zod";

export const roleSchema = z.enum(ROLES);
export const currencySchema = z.enum(CURRENCIES);
export const localeSchema = z.enum(["pl", "en"]);

export const uuidSchema = z.uuid();

export const moneySchema = z.object({
  amountMinor: z.number().int(),
  currency: currencySchema,
});

export const propertyLocationSchema = z.object({
  city: z.string().trim().min(1).max(120),
  country: z
    .string()
    .trim()
    .length(2)
    .regex(/^[A-Z]{2}$/),
  timezone: z.string().trim().min(1).max(64),
});

export const emailSchema = z.email().max(320);

export const devSessionRequestSchema = z.object({
  role: roleSchema,
  locale: localeSchema.optional(),
});

export const enquirySchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: emailSchema,
  message: z.string().trim().min(10).max(2000),
  city: z.string().trim().min(1).max(120).optional(),
});

export type DevSessionRequest = z.infer<typeof devSessionRequestSchema>;
export type EnquiryInput = z.infer<typeof enquirySchema>;
export type MoneyInput = z.infer<typeof moneySchema>;

export {
  assignManagerSchema,
  createOwnershipSchema,
  documentKindSchema,
  managementStatusSchema,
  onboardLandlordSchema,
  propertyAvailabilitySchema,
  registerDocumentSchema,
  registerPropertySchema,
  updateManagementStatusSchema,
  updatePropertyAvailabilitySchema,
  type AssignManagerInput,
  type CreateOwnershipInput,
  type OnboardLandlordInput,
  type RegisterDocumentInput,
  type RegisterPropertyInput,
} from "./property";
