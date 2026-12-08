import { describe, expect, it } from "vitest";
import { formatDay, fullName } from "./format";

describe("formatDay", () => {
  it("does not shift DATE values by the local time zone", () => {
    expect(formatDay(new Date("2026-01-01T00:00:00.000Z"))).toBe("Jan 1, 2026");
  });
});

describe("fullName", () => {
  it("joins first and last name", () => {
    expect(fullName({ firstName: "Ana", lastName: "Okafor" })).toBe("Ana Okafor");
  });
});
