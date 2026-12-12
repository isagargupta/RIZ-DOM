import { describe, expect, it } from "vitest";
import { QUEUE_NAMES } from "./queues";

describe("worker queues", () => {
  it("declares background workflow queues without running jobs in the browser", () => {
    expect(QUEUE_NAMES).toContain("rent-reminders");
    expect(QUEUE_NAMES).toContain("maintenance-escalation");
  });
});
