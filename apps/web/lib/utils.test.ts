import { describe, expect, it } from "vitest";
import { formatStatus } from "./utils";

describe("formatStatus", () => {
  it("formats workflow enums for dashboard display", () => {
    expect(formatStatus("IN_PROGRESS")).toBe("In Progress");
  });
});
