import { describe, expect, it } from "vitest";
import { ForbiddenError, toErrorResponse } from "./errors";

describe("error mapping", () => {
  it("exposes application errors and hides unexpected internals", () => {
    const forbidden = toErrorResponse(new ForbiddenError());
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.error.code).toBe("FORBIDDEN");

    const hidden = toErrorResponse(new Error("database password leaked"));
    expect(hidden.status).toBe(500);
    expect(hidden.body.error.message).toBe("An unexpected error occurred.");
    expect(hidden.body.error.message).not.toContain("password");
  });
});
