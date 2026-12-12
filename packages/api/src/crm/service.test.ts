import { describe, expect, it } from "vitest";
import { enquirySchema, listingSearchSchema, createListingSchema } from "@rizdom/validation";

describe("crm validation boundaries", () => {
  it("accepts a public enquiry with optional listing slug and viewing request", () => {
    const parsed = enquirySchema.parse({
      name: "Anna Kowalska",
      email: "anna@example.com",
      message: "Interesuje mnie mieszkanie w Warszawie.",
      city: "Warszawa",
      listingSlug: "dev-seed-warszawa-m1",
      requestViewing: true,
      preferredViewingAt: "2026-12-20T15:00:00.000Z",
    });
    expect(parsed.listingSlug).toBe("dev-seed-warszawa-m1");
    expect(parsed.requestViewing).toBe(true);
  });

  it("rejects incomplete enquiries", () => {
    expect(() =>
      enquirySchema.parse({
        name: "A",
        email: "bad",
        message: "short",
      }),
    ).toThrow();
  });

  it("accepts listing search filters", () => {
    const parsed = listingSearchSchema.parse({
      city: "Warszawa",
      country: "PL",
      minRentMinor: 100000,
      maxRentMinor: 500000,
      bedrooms: 2,
    });
    expect(parsed.city).toBe("Warszawa");
    expect(parsed.country).toBe("PL");
  });

  it("requires slug-safe listing identity", () => {
    expect(() =>
      createListingSchema.parse({
        propertyId: "00000000-0000-4000-8000-000000000099",
        slug: "Bad Slug",
        headline: "Test",
        summary: "A summary that is long enough.",
        rentAmountMinor: 350000,
      }),
    ).toThrow();
  });
});
