import { describe, expect, it } from "vitest";
import { createSessionToken, readSessionToken } from "./session";

const secret = "test-session-secret-value-32chars";

describe("session tokens", () => {
  it("round-trips a signed session", async () => {
    const token = await createSessionToken(
      {
        userId: "user-1",
        email: "dev.landlord@rizdom.local",
        displayName: "Dev Landlord",
        roles: ["LANDLORD"],
        locale: "pl",
      },
      secret,
      "development",
    );
    const session = await readSessionToken(token, secret);
    expect(session?.roles).toEqual(["LANDLORD"]);
    expect(session?.mode).toBe("development");
  });

  it("rejects a tampered token", async () => {
    const token = await createSessionToken(
      {
        userId: "user-1",
        email: "dev.tenant@rizdom.local",
        displayName: "Dev Tenant",
        roles: ["TENANT"],
        locale: "pl",
      },
      secret,
      "development",
    );
    const tampered = `${token.slice(0, -2)}aa`;
    expect(await readSessionToken(tampered, secret)).toBeNull();
  });

  it("rejects a token signed with another secret", async () => {
    const token = await createSessionToken(
      {
        userId: "user-1",
        email: "dev.admin@rizdom.local",
        displayName: "Dev Admin",
        roles: ["ADMIN"],
        locale: "en",
      },
      secret,
      "development",
    );
    expect(await readSessionToken(token, "another-session-secret-value-32ch")).toBeNull();
  });
});
