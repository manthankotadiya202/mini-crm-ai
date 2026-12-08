import { describe, expect, it } from "vitest";
import { formatCents, parseDollarsToCents, sumCents } from "./money";

describe("parseDollarsToCents", () => {
  it.each([
    ["25", 2500],
    ["25.5", 2550],
    ["25.05", 2505],
    ["1,250.00", 125000],
    ["$40", 4000],
    ["  0.01 ", 1],
  ])("parses %s as %i cents", (input, expected) => {
    expect(parseDollarsToCents(input)).toBe(expected);
  });

  it("avoids floating point rounding errors", () => {
    // 19.99 * 100 is 1998.9999999999998 in floating point
    expect(parseDollarsToCents("19.99")).toBe(1999);
    expect(parseDollarsToCents("0.29")).toBe(29);
  });

  it.each(["", "abc", "-5", "0", "0.00", "1.234", "12.", ".5", "1e3", "100000001"])(
    "rejects %j",
    (input) => {
      expect(parseDollarsToCents(input)).toBeNull();
    },
  );
});

describe("formatCents", () => {
  it("formats cents as Canadian dollars by default", () => {
    expect(formatCents(123456)).toBe("$1,234.56");
  });

  it("refuses fractional cents", () => {
    expect(() => formatCents(10.5)).toThrow(TypeError);
  });
});

describe("sumCents", () => {
  it("adds integer cents exactly", () => {
    expect(sumCents([10, 20, 1999])).toBe(2029);
    expect(sumCents([])).toBe(0);
  });

  it("throws on non-integer input", () => {
    expect(() => sumCents([1, 0.5])).toThrow(TypeError);
  });
});
