import { describe, expect, it } from "vitest";
import { canAccessAssignedJob } from "@rizdom/auth";
import {
  assignContractorSchema,
  createTicketSchema,
  decideQuotationSchema,
  escalateTicketSchema,
  markRepairDoneSchema,
  submitQuotationSchema,
  tenantConfirmSchema,
  triageTicketSchema,
} from "@rizdom/validation";
import { assertContractorJobAccess } from "./service";

describe("maintenance validation boundaries", () => {
  it("accepts ticket create with category and emergency priority", () => {
    const parsed = createTicketSchema.parse({
      propertyId: "00000000-0000-4000-8000-000000000020",
      title: "Leaking pipe under sink",
      description: "Water pooling under the kitchen sink since this morning.",
      category: "PLUMBING",
      priority: "EMERGENCY",
    });
    expect(parsed.category).toBe("PLUMBING");
    expect(parsed.priority).toBe("EMERGENCY");
  });

  it("accepts triage, assign, quotation, and confirmation payloads", () => {
    expect(
      triageTicketSchema.parse({
        ticketId: "00000000-0000-4000-8000-000000000021",
        priority: "HIGH",
        category: "ELECTRICAL",
      }).priority,
    ).toBe("HIGH");
    expect(
      assignContractorSchema.parse({
        ticketId: "00000000-0000-4000-8000-000000000021",
        contractorProfileId: "00000000-0000-4000-8000-000000000022",
        requestQuotation: true,
      }).requestQuotation,
    ).toBe(true);
    expect(
      submitQuotationSchema.parse({
        jobId: "00000000-0000-4000-8000-000000000023",
        amountMinor: 35000,
      }).amountMinor,
    ).toBe(35000);
    expect(
      decideQuotationSchema.parse({
        jobId: "00000000-0000-4000-8000-000000000023",
        decision: "ACCEPTED",
      }).decision,
    ).toBe("ACCEPTED");
    expect(
      markRepairDoneSchema.parse({
        jobId: "00000000-0000-4000-8000-000000000023",
        notes: "Replaced valve",
      }).notes,
    ).toContain("valve");
    expect(
      tenantConfirmSchema.parse({
        ticketId: "00000000-0000-4000-8000-000000000021",
        confirmed: true,
      }).confirmed,
    ).toBe(true);
    expect(
      escalateTicketSchema.parse({
        ticketId: "00000000-0000-4000-8000-000000000021",
        reason: "Flood risk",
        kind: "EMERGENCY",
      }).kind,
    ).toBe("EMERGENCY");
  });
});

describe("contractor isolation", () => {
  it("limits contractors to their assigned user id", () => {
    const contractor = {
      userId: "00000000-0000-4000-8000-000000000010",
      email: "dev.contractor@rizdom.local",
      displayName: "Dev Contractor",
      locale: "pl" as const,
      roles: ["CONTRACTOR" as const],
    };
    expect(canAccessAssignedJob(contractor, "00000000-0000-4000-8000-000000000010")).toBe(true);
    expect(canAccessAssignedJob(contractor, "00000000-0000-4000-8000-000000000099")).toBe(false);
    expect(
      assertContractorJobAccess(contractor, "00000000-0000-4000-8000-000000000010"),
    ).toBe(true);
  });
});
