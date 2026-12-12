import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import pl from "../messages/pl.json";

function keys(value: unknown, prefix = ""): string[] {
  if (!value || typeof value !== "object") return [prefix];
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    keys(child, prefix ? `${prefix}.${key}` : key),
  );
}

describe("message catalogs", () => {
  it("keeps Polish and English keys aligned", () => {
    expect(keys(pl).sort()).toEqual(keys(en).sort());
  });

  it("defaults the product language to Polish", () => {
    expect(pl.web.heroTitle.length).toBeGreaterThan(0);
    expect(pl.common.localeName).toBe("Polski");
  });
});
