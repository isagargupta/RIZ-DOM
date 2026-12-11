import { describe, expect, it } from "vitest";
import {
  confirmPaymentSchema,
  createPaymentIntentSchema,
  generateLandlordStatementSchema,
  issueRentInvoiceSchema,
  recordExpenseSchema,
  recordManagementFeeSchema,
  reverseLedgerEntrySchema,
} from "@rizdom/validation";
import { loadServerEnv, resolvePaymentProvider } from "@rizdom/config";

describe("finance validation boundaries", () => {
  it("accepts rent invoice issue payloads", () => {
    const parsed = issueRentInvoiceSchema.parse({
      tenancyId: "00000000-0000-4000-8000-000000000010",
      periodStart: "2026-12-01",
      periodEnd: "2026-12-31",
      amountMinor: 450000,
    });
    expect(parsed.amountMinor).toBe(450000);
    expect(parsed.issue).toBe(true);
  });

  it("requires a server confirmation source for payments", () => {
    expect(() =>
      confirmPaymentSchema.parse({
        providerRef: "mock_abc123456789",
        source: "browser_paid",
      }),
    ).toThrow();
    expect(
      confirmPaymentSchema.parse({
        providerRef: "mock_abc123456789",
        source: "mock_server",
      }).source,
    ).toBe("mock_server");
  });

  it("accepts payment intent, fee, expense, statement, and reversal payloads", () => {
    expect(
      createPaymentIntentSchema.parse({
        invoiceId: "00000000-0000-4000-8000-000000000011",
      }).invoiceId,
    ).toContain("00000000");
    expect(
      recordManagementFeeSchema.parse({
        propertyId: "00000000-0000-4000-8000-000000000012",
        periodStart: "2026-12-01",
        periodEnd: "2026-12-31",
        amountMinor: 45000,
        description: "December management fee",
      }).amountMinor,
    ).toBe(45000);
    expect(
      recordExpenseSchema.parse({
        propertyId: "00000000-0000-4000-8000-000000000012",
        amountMinor: 12000,
        category: "utilities",
        description: "Shared electricity top-up",
      }).category,
    ).toBe("utilities");
    expect(
      generateLandlordStatementSchema.parse({
        landlordProfileId: "00000000-0000-4000-8000-000000000013",
        periodStart: "2026-12-01",
        periodEnd: "2026-12-31",
      }).issue,
    ).toBe(true);
    expect(
      reverseLedgerEntrySchema.parse({
        entryId: "00000000-0000-4000-8000-000000000014",
        memo: "Correct misposted rent allocation",
      }).memo,
    ).toContain("Correct");
  });
});

describe("payment provider resolution", () => {
  it("forces MOCK when credentials are absent", () => {
    const env = loadServerEnv({
      NODE_ENV: "development",
      PAYMENT_PROVIDER: "stripe",
    });
    expect(resolvePaymentProvider(env)).toBe("MOCK");
  });

  it("selects Stripe when a secret key is present", () => {
    const env = loadServerEnv({
      NODE_ENV: "development",
      PAYMENT_PROVIDER: "stripe",
      STRIPE_SECRET_KEY: "sk_test_example",
    });
    expect(resolvePaymentProvider(env)).toBe("STRIPE");
  });
});
