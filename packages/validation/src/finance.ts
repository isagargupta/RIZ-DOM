import { CURRENCIES } from "@rizdom/types";
import { z } from "zod";

const uuid = z.uuid();
const currencySchema = z.enum(CURRENCIES);

export const invoiceStatusSchema = z.enum([
  "DRAFT",
  "ISSUED",
  "PARTIALLY_PAID",
  "PAID",
  "VOID",
  "OVERDUE",
]);

export const paymentProviderKindSchema = z.enum(["MOCK", "PRZELEWY24", "PAYU", "STRIPE"]);

export const issueRentInvoiceSchema = z.object({
  tenancyId: uuid,
  periodStart: z.coerce.date(),
  periodEnd: z.coerce.date(),
  amountMinor: z.number().int().positive().optional(),
  dueAt: z.coerce.date().optional(),
  issue: z.boolean().optional().default(true),
});

export const createPaymentIntentSchema = z.object({
  invoiceId: uuid,
});

export const confirmPaymentSchema = z.object({
  providerRef: z.string().trim().min(8).max(120),
  /** Server/mock/webhook path only — never trust a browser "paid" flag. */
  source: z.enum(["mock_server", "webhook", "provider_callback"]),
});

export const recordManagementFeeSchema = z.object({
  propertyId: uuid,
  landlordProfileId: uuid.optional(),
  periodStart: z.coerce.date(),
  periodEnd: z.coerce.date(),
  amountMinor: z.number().int().positive(),
  currency: currencySchema.optional().default("PLN"),
  description: z.string().trim().min(3).max(500),
});

export const recordExpenseSchema = z.object({
  propertyId: uuid,
  amountMinor: z.number().int().positive(),
  currency: currencySchema.optional().default("PLN"),
  category: z.string().trim().min(2).max(80),
  description: z.string().trim().min(3).max(500),
  occurredAt: z.coerce.date().optional(),
  post: z.boolean().optional().default(true),
});

export const generateLandlordStatementSchema = z.object({
  landlordProfileId: uuid,
  periodStart: z.coerce.date(),
  periodEnd: z.coerce.date(),
  issue: z.boolean().optional().default(true),
});

export const reverseLedgerEntrySchema = z.object({
  entryId: uuid,
  memo: z.string().trim().min(3).max(500).optional(),
});

export type IssueRentInvoiceInput = z.infer<typeof issueRentInvoiceSchema>;
export type CreatePaymentIntentInput = z.infer<typeof createPaymentIntentSchema>;
export type ConfirmPaymentInput = z.infer<typeof confirmPaymentSchema>;
export type RecordManagementFeeInput = z.infer<typeof recordManagementFeeSchema>;
export type RecordExpenseInput = z.infer<typeof recordExpenseSchema>;
export type GenerateLandlordStatementInput = z.infer<typeof generateLandlordStatementSchema>;
