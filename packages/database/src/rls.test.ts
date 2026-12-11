import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const sql = readFileSync(
  join(
    dirname(fileURLToPath(import.meta.url)),
    "../prisma/migrations/20261211190000_property_rls/migration.sql",
  ),
  "utf8",
);

describe("property RLS migration", () => {
  it("enables RLS on property isolation tables", () => {
    for (const table of [
      "Property",
      "PropertyOwnership",
      "PropertyManagementAssignment",
      "Document",
      "LandlordProfile",
    ]) {
      expect(sql).toContain(`ALTER TABLE "${table}" ENABLE ROW LEVEL SECURITY`);
    }
  });

  it("keys policies to app.current_user_id and ownership or management", () => {
    expect(sql).toContain("app.current_user_id");
    expect(sql).toContain("app_user_owns_property");
    expect(sql).toContain("app_user_manages_property");
  });
});
