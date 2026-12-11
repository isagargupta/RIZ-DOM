import { CURRENCIES } from "@rizdom/types";
import { z } from "zod";

const uuid = z.uuid();
const currencySchema = z.enum(CURRENCIES);

export const maintenanceCategorySchema = z.enum([
  "PLUMBING",
  "ELECTRICAL",
  "HVAC",
  "APPLIANCES",
  "GENERAL",
  "STRUCTURAL",
  "OTHER",
]);

export const maintenancePrioritySchema = z.enum(["LOW", "NORMAL", "HIGH", "EMERGENCY"]);

export const maintenanceStatusSchema = z.enum([
  "DRAFT",
  "OPEN",
  "TRIAGED",
  "ASSIGNED",
  "IN_PROGRESS",
  "AWAITING_TENANT_CONFIRMATION",
  "COMPLETED",
  "CANCELLED",
]);

export const quotationStatusSchema = z.enum([
  "NONE",
  "REQUESTED",
  "SUBMITTED",
  "ACCEPTED",
  "REJECTED",
]);

export const createTicketSchema = z.object({
  propertyId: uuid,
  tenancyId: uuid.optional(),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(8).max(4000),
  category: maintenanceCategorySchema.optional().default("GENERAL"),
  priority: maintenancePrioritySchema.optional().default("NORMAL"),
});

export const triageTicketSchema = z.object({
  ticketId: uuid,
  priority: maintenancePrioritySchema.optional(),
  category: maintenanceCategorySchema.optional(),
  note: z.string().trim().min(3).max(1000).optional(),
});

export const assignContractorSchema = z.object({
  ticketId: uuid,
  contractorProfileId: uuid,
  scheduledAt: z.coerce.date().optional(),
  requestQuotation: z.boolean().optional().default(false),
  notes: z.string().trim().max(2000).optional(),
});

export const updateJobScheduleSchema = z.object({
  jobId: uuid,
  scheduledAt: z.coerce.date().nullable(),
  notes: z.string().trim().max(2000).optional(),
});

export const submitQuotationSchema = z.object({
  jobId: uuid,
  amountMinor: z.number().int().positive(),
  currency: currencySchema.optional().default("PLN"),
  notes: z.string().trim().max(2000).optional(),
});

export const decideQuotationSchema = z.object({
  jobId: uuid,
  decision: z.enum(["ACCEPTED", "REJECTED"]),
  notes: z.string().trim().max(1000).optional(),
});

export const startJobSchema = z.object({
  jobId: uuid,
  notes: z.string().trim().max(2000).optional(),
});

export const markRepairDoneSchema = z.object({
  jobId: uuid,
  notes: z.string().trim().min(3).max(2000).optional(),
});

export const tenantConfirmSchema = z.object({
  ticketId: uuid,
  confirmed: z.boolean(),
  notes: z.string().trim().max(1000).optional(),
});

export const cancelTicketSchema = z.object({
  ticketId: uuid,
  reason: z.string().trim().min(3).max(1000),
});

export const escalateTicketSchema = z.object({
  ticketId: uuid,
  reason: z.string().trim().min(3).max(1000),
  kind: z.enum(["EMERGENCY", "OVERDUE", "MANUAL"]).optional().default("MANUAL"),
});

export type CreateTicketInput = z.infer<typeof createTicketSchema>;
export type TriageTicketInput = z.infer<typeof triageTicketSchema>;
export type AssignContractorInput = z.infer<typeof assignContractorSchema>;
export type UpdateJobScheduleInput = z.infer<typeof updateJobScheduleSchema>;
export type SubmitQuotationInput = z.infer<typeof submitQuotationSchema>;
export type DecideQuotationInput = z.infer<typeof decideQuotationSchema>;
export type StartJobInput = z.infer<typeof startJobSchema>;
export type MarkRepairDoneInput = z.infer<typeof markRepairDoneSchema>;
export type TenantConfirmInput = z.infer<typeof tenantConfirmSchema>;
export type CancelTicketInput = z.infer<typeof cancelTicketSchema>;
export type EscalateTicketInput = z.infer<typeof escalateTicketSchema>;
