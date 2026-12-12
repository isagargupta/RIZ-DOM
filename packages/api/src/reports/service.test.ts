import { describe, expect, it } from "vitest";
import { executiveReportQuerySchema, propertyLocationFilterSchema } from "@rizdom/validation";

describe("executive report query", () => {
  it("accepts optional city/country filters", () => {
    expect(
      executiveReportQuerySchema.parse({
        city: "Warszawa",
        country: "PL",
      }),
    ).toMatchObject({ city: "Warszawa", country: "PL" });
  });

  it("rejects lowercase country codes", () => {
    expect(() => executiveReportQuerySchema.parse({ country: "pl" })).toThrow();
  });

  it("accepts property location filters for multi-city lists", () => {
    expect(propertyLocationFilterSchema.parse({ city: "Kraków", country: "PL" }).city).toBe(
      "Kraków",
    );
  });
});

describe("kpi math conventions", () => {
  it("treats occupancy as occupied managed properties over managed properties", () => {
    const managed = 10;
    const occupied = 7;
    expect(occupied / managed).toBeCloseTo(0.7);
  });

  it("treats rent collection as paid minor over billed minor", () => {
    const billed = 450000;
    const collected = 225000;
    expect(collected / billed).toBeCloseTo(0.5);
  });
});
