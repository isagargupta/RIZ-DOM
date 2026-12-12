import { describe, expect, it } from "vitest";
import type { PropertyAccessRecord, SessionActor } from "@rizdom/types";
import {
  canAccessAssignedJob,
  canAccessProperty,
  canAccessSurface,
  hasPermission,
} from "./rbac";

function actor(partial: Partial<SessionActor> & Pick<SessionActor, "roles" | "userId">): SessionActor {
  return {
    email: "user@example.com",
    displayName: "User",
    locale: "pl",
    ...partial,
  };
}

const property: PropertyAccessRecord = {
  propertyId: "prop-1",
  ownerUserIds: ["landlord-1"],
  managerUserIds: ["pm-1"],
  tenantUserIds: ["tenant-1"],
  contractorUserIds: ["contractor-1"],
};

describe("RBAC", () => {
  it("grants finance payout to the finance manager and denies it to sales", () => {
    expect(hasPermission(["FINANCE_MANAGER"], "finance.payout")).toBe(true);
    expect(hasPermission(["SALES_AGENT"], "finance.payout")).toBe(false);
    expect(hasPermission(["SALES_AGENT"], "finance.write")).toBe(false);
  });

  it("keeps landlord funds permissions away from tenant portal users", () => {
    expect(hasPermission(["TENANT"], "finance.payout")).toBe(false);
    expect(hasPermission(["TENANT"], "portal.landlord")).toBe(false);
    expect(hasPermission(["LANDLORD"], "portal.admin")).toBe(false);
  });

  it("blocks a tenant from the landlord surface", () => {
    const tenant = actor({ userId: "tenant-1", roles: ["TENANT"] });
    expect(canAccessSurface(tenant, "landlord")).toBe(false);
    expect(canAccessSurface(tenant, "tenant")).toBe(true);
    expect(canAccessSurface(tenant, "admin")).toBe(false);
  });

  it("isolates property access by ownership, tenancy, assignment, and management", () => {
    expect(
      canAccessProperty(actor({ userId: "landlord-1", roles: ["LANDLORD"] }), property),
    ).toBe(true);
    expect(
      canAccessProperty(actor({ userId: "landlord-2", roles: ["LANDLORD"] }), property),
    ).toBe(false);
    expect(canAccessProperty(actor({ userId: "tenant-1", roles: ["TENANT"] }), property)).toBe(true);
    expect(canAccessProperty(actor({ userId: "tenant-2", roles: ["TENANT"] }), property)).toBe(
      false,
    );
    expect(
      canAccessProperty(actor({ userId: "contractor-1", roles: ["CONTRACTOR"] }), property),
    ).toBe(true);
    expect(
      canAccessProperty(actor({ userId: "contractor-2", roles: ["CONTRACTOR"] }), property),
    ).toBe(false);
    expect(
      canAccessProperty(actor({ userId: "pm-1", roles: ["PROPERTY_MANAGER"] }), property),
    ).toBe(true);
    expect(
      canAccessProperty(actor({ userId: "pm-2", roles: ["PROPERTY_MANAGER"] }), property),
    ).toBe(false);
  });

  it("limits contractors to assigned jobs", () => {
    const contractor = actor({ userId: "contractor-1", roles: ["CONTRACTOR"] });
    expect(canAccessAssignedJob(contractor, "contractor-1")).toBe(true);
    expect(canAccessAssignedJob(contractor, "contractor-2")).toBe(false);
  });
});
