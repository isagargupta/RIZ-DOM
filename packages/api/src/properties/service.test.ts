import { describe, expect, it } from "vitest";
import { canAccessProperty, hasPermission } from "@rizdom/auth";
import type { PropertyAccessRecord, SessionActor } from "@rizdom/types";
import { createOwnershipSchema, registerPropertySchema } from "@rizdom/validation";

function actor(
  partial: Partial<SessionActor> & Pick<SessionActor, "roles" | "userId">,
): SessionActor {
  return {
    email: "user@example.com",
    displayName: "User",
    locale: "pl",
    ...partial,
  };
}

describe("property domain boundaries", () => {
  it("requires city, country, and timezone on registration", () => {
    const ok = registerPropertySchema.safeParse({
      name: "Mieszkanie Mokotów",
      addressLine1: "ul. Testowa 1",
      city: "Warszawa",
      country: "PL",
      timezone: "Europe/Warsaw",
    });
    expect(ok.success).toBe(true);

    const missingTz = registerPropertySchema.safeParse({
      name: "Mieszkanie",
      addressLine1: "ul. Testowa 1",
      city: "Warszawa",
      country: "PL",
    });
    expect(missingTz.success).toBe(false);
  });

  it("keeps ownership share in basis points", () => {
    const parsed = createOwnershipSchema.parse({
      propertyId: "00000000-0000-4000-8000-000000000101",
      landlordProfileId: "00000000-0000-4000-8000-000000000102",
      shareBasisPoints: 5000,
      isPrimary: true,
      startsOn: "2026-01-01",
    });
    expect(parsed.shareBasisPoints).toBe(5000);
  });

  it("allows landlords ownership.read but not ownership.write", () => {
    expect(hasPermission(["LANDLORD"], "ownership.read")).toBe(true);
    expect(hasPermission(["LANDLORD"], "ownership.write")).toBe(false);
    expect(hasPermission(["LANDLORD"], "properties.assign_management")).toBe(false);
  });

  it("isolates portfolio visibility by ownership", () => {
    const record: PropertyAccessRecord = {
      propertyId: "p1",
      ownerUserIds: ["landlord-a"],
      managerUserIds: ["pm-1"],
      tenantUserIds: [],
      contractorUserIds: [],
    };
    expect(canAccessProperty(actor({ userId: "landlord-a", roles: ["LANDLORD"] }), record)).toBe(
      true,
    );
    expect(canAccessProperty(actor({ userId: "landlord-b", roles: ["LANDLORD"] }), record)).toBe(
      false,
    );
  });
});
