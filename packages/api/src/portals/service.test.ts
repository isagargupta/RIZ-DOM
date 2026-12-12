import { describe, expect, it } from "vitest";
import {
  createAnnouncementSchema,
  createPortalMessageSchema,
  onboardTenantSchema,
} from "@rizdom/validation";

describe("portal validation boundaries", () => {
  it("accepts announcement create payloads", () => {
    const parsed = createAnnouncementSchema.parse({
      title: "Winter heating notice",
      body: "Please keep radiators clear during December maintenance checks.",
      audience: "TENANTS",
      publish: true,
    });
    expect(parsed.audience).toBe("TENANTS");
  });

  it("accepts portal messages", () => {
    const parsed = createPortalMessageSchema.parse({
      subject: "Question about keys",
      body: "When will the spare key be available at the office?",
    });
    expect(parsed.subject).toContain("keys");
  });

  it("accepts optional tenant onboarding display name", () => {
    expect(onboardTenantSchema.parse({}).displayName).toBeUndefined();
    expect(onboardTenantSchema.parse({ displayName: "Anna" }).displayName).toBe("Anna");
  });
});
