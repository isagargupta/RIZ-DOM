import { describe, expect, it } from "vitest";
import {
  assertNoPublicSecrets,
  getSessionSecret,
  isDevSessionEnabled,
  loadServerEnv,
} from "./index";

describe("environment validation", () => {
  it("rejects a public service-role key", () => {
    expect(() =>
      assertNoPublicSecrets({
        NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY: "should-not-exist",
      }),
    ).toThrow(/service-role|never be exposed/i);
  });

  it("disables development sessions in production", () => {
    const env = loadServerEnv({
      NODE_ENV: "production",
      AUTH_DEV_SESSIONS: "true",
      AUTH_SESSION_SECRET: "a".repeat(32),
    });
    expect(isDevSessionEnabled(env)).toBe(false);
  });

  it("requires a long session secret in production", () => {
    expect(() =>
      loadServerEnv({
        NODE_ENV: "production",
        AUTH_SESSION_SECRET: "short",
      }),
    ).toThrow(/AUTH_SESSION_SECRET/);
  });

  it("uses a development fallback secret outside production", () => {
    const env = loadServerEnv({ NODE_ENV: "development" });
    expect(getSessionSecret(env).length).toBeGreaterThanOrEqual(32);
  });
});
