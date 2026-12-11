import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const schema = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "../prisma/schema.prisma"),
  "utf8",
);

describe("prisma schema invariants", () => {
  it("uses UUID primary keys", () => {
    expect(schema).toContain('@default(uuid()) @db.Uuid');
    expect(schema).not.toMatch(/id\s+Int\s+@id/);
  });

  it("stores money as integer minor units with currency", () => {
    expect(schema).toContain("rentAmountMinor");
    expect(schema).toContain("amountMinor");
    expect(schema).toContain("currency");
    expect(schema).toContain("depositAmountMinor");
  });

  it("keeps ownership separate from management and records location", () => {
    expect(schema).toContain("model PropertyOwnership");
    expect(schema).toContain("model PropertyManagementAssignment");
    expect(schema).toContain("city");
    expect(schema).toContain("country");
    expect(schema).toContain("timezone");
  });

  it("separates ledger account kinds for landlord funds and company revenue", () => {
    expect(schema).toContain("RENT_COLLECTION");
    expect(schema).toContain("COMPANY_REVENUE");
    expect(schema).toContain("LANDLORD_PAYABLE");
  });
});
