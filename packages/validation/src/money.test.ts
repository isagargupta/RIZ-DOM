import { describe, expect, it } from "vitest";
import { moneySchema, propertyLocationSchema } from "./index";

describe("moneySchema", () => {
  it("accepts integer minor units with an explicit currency", () => {
    const parsed = moneySchema.parse({ amountMinor: 250000, currency: "PLN" });
    expect(parsed.amountMinor).toBe(250000);
    expect(parsed.currency).toBe("PLN");
  });

  it("rejects fractional minor units", () => {
    const result = moneySchema.safeParse({ amountMinor: 10.5, currency: "PLN" });
    expect(result.success).toBe(false);
  });
});

describe("propertyLocationSchema", () => {
  it("requires city, ISO country, and timezone", () => {
    const parsed = propertyLocationSchema.parse({
      city: "Warszawa",
      country: "PL",
      timezone: "Europe/Warsaw",
    });
    expect(parsed.city).toBe("Warszawa");
  });

  it("rejects a missing timezone", () => {
    const result = propertyLocationSchema.safeParse({
      city: "Kraków",
      country: "PL",
    });
    expect(result.success).toBe(false);
  });
});
