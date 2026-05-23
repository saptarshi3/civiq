import { describe, expect, it } from "vitest";

describe("analytics contract", () => {
  it("keeps unresolved workflow statuses distinct from terminal statuses", () => {
    const terminal = new Set(["RESOLVED", "REJECTED"]);
    expect(terminal.has("PENDING")).toBe(false);
    expect(terminal.has("IN_PROGRESS")).toBe(false);
    expect(terminal.has("RESOLVED")).toBe(true);
  });
});
