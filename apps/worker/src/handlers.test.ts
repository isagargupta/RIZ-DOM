import { describe, expect, it } from "vitest";
import { QUEUE_NAMES } from "./queues";

describe("worker automation queues", () => {
  it("includes notification and event scanner queues", () => {
    expect(QUEUE_NAMES).toEqual(
      expect.arrayContaining([
        "notifications",
        "rent-reminders",
        "maintenance-escalation",
        "statements",
      ]),
    );
  });
});
