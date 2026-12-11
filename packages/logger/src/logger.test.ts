import { describe, expect, it } from "vitest";
import { redactForTest } from "./index";

describe("logger redaction", () => {
  it("redacts secrets and leaves ordinary fields", () => {
    const result = redactForTest({
      email: "owner@example.com",
      password: "super-secret",
      nested: { authorization: "Bearer abc", city: "Gdańsk" },
    }) as Record<string, unknown>;

    expect(result.email).toBe("owner@example.com");
    expect(result.password).toBe("[redacted]");
    expect((result.nested as Record<string, unknown>).authorization).toBe("[redacted]");
    expect((result.nested as Record<string, unknown>).city).toBe("Gdańsk");
  });
});
