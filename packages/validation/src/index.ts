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

export type DevSessionRequest = z.infer<typeof devSessionRequestSchema>;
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

export {
  createListingSchema,
  enquirySchema,
  leadStatusSchema,
  listingSearchSchema,
  publishListingSchema,
  scheduleViewingSchema,
  updateLeadStatusSchema,
  updateViewingStatusSchema,
  viewingStatusSchema,
  type CreateListingInput,
  type EnquiryInput,
  type ListingSearchInput,
  type ScheduleViewingInput,
  type UpdateLeadStatusInput,
} from "./crm";

export {
  announcementAudienceSchema,
  createAnnouncementSchema,
  createPortalMessageSchema,
  onboardTenantSchema,
  type CreateAnnouncementInput,
  type CreatePortalMessageInput,
} from "./portal";

export {
  confirmPaymentSchema,
  createPaymentIntentSchema,
  generateLandlordStatementSchema,
  invoiceStatusSchema,
  issueRentInvoiceSchema,
  paymentProviderKindSchema,
  recordExpenseSchema,
  recordManagementFeeSchema,
  reverseLedgerEntrySchema,
  type ConfirmPaymentInput,
  type CreatePaymentIntentInput,
  type GenerateLandlordStatementInput,
  type IssueRentInvoiceInput,
  type RecordExpenseInput,
  type RecordManagementFeeInput,
} from "./finance";

export {
  assignContractorSchema,
  cancelTicketSchema,
  createTicketSchema,
  decideQuotationSchema,
  escalateTicketSchema,
  maintenanceCategorySchema,
  maintenancePrioritySchema,
  maintenanceStatusSchema,
  markRepairDoneSchema,
  quotationStatusSchema,
  startJobSchema,
  submitQuotationSchema,
  tenantConfirmSchema,
  triageTicketSchema,
  updateJobScheduleSchema,
  type AssignContractorInput,
  type CancelTicketInput,
  type CreateTicketInput,
  type DecideQuotationInput,
  type EscalateTicketInput,
  type MarkRepairDoneInput,
  type StartJobInput,
  type SubmitQuotationInput,
  type TenantConfirmInput,
  type TriageTicketInput,
  type UpdateJobScheduleInput,
} from "./maintenance";

export {
  enqueueNotificationSchema,
  notificationChannelSchema,
  notificationEventTypeSchema,
  notificationStatusSchema,
  scanAutomationSchema,
  updateNotificationPreferenceSchema,
  type EnqueueNotificationInput,
  type ScanAutomationInput,
  type UpdateNotificationPreferenceInput,
} from "./notifications";

export {
  executiveReportQuerySchema,
  propertyLocationFilterSchema,
  type ExecutiveReportQuery,
  type PropertyLocationFilter,
} from "./reports";
