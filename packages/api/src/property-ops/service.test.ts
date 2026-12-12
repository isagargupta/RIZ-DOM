import { describe, expect, it } from "vitest";
import { hasPermission } from "@rizdom/auth";

describe("property-ops access matrix", () => {
  it("admins and property managers can list ops data", () => {
    expect(hasPermission(["ADMIN"], "portal.admin")).toBe(true);
    expect(hasPermission(["PROPERTY_MANAGER"], "properties.read")).toBe(true);
  });

  it("landlord and tenant portal roles can open their ops surfaces", () => {
    expect(hasPermission(["LANDLORD"], "portal.landlord")).toBe(true);
    expect(hasPermission(["TENANT"], "portal.tenant")).toBe(true);
  });

  it("contractors lack property ops portal permissions", () => {
    expect(hasPermission(["CONTRACTOR"], "portal.admin")).toBe(false);
    expect(hasPermission(["CONTRACTOR"], "portal.landlord")).toBe(false);
    expect(hasPermission(["CONTRACTOR"], "portal.tenant")).toBe(false);
    expect(hasPermission(["CONTRACTOR"], "properties.read")).toBe(false);
  });
});
