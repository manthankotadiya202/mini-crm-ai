import { describe, expect, it } from "vitest";
import { compactDollars, niceTicks } from "./chart-tokens";

describe("compactDollars", () => {
  it("formats cents as short dollar labels", () => {
    expect(compactDollars(0)).toBe("$0");
    expect(compactDollars(50_000)).toBe("$500");
    expect(compactDollars(150_000)).toBe("$1.5K");
    expect(compactDollars(1_200_000)).toBe("$12K");
  });
});

describe("niceTicks", () => {
  it("returns round ticks that cover the maximum", () => {
    const ticks = niceTicks(1_234_500);
    expect(ticks[0]).toBe(0);
    expect(ticks.at(-1)).toBeGreaterThanOrEqual(1_234_500);
    expect(ticks).toEqual([0, 500_000, 1_000_000, 1_500_000, 2_000_000]);
  });

  it("has a sensible default when there is no data", () => {
    expect(niceTicks(0)).toHaveLength(5);
  });
});
