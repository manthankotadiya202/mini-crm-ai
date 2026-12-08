import { describe, expect, it } from "vitest";
import { buildTimeline, groupByYear } from "./timeline";

const donation = (id: string, date: string) => ({
  id,
  date: new Date(date),
  amountCents: 5000,
  currency: "CAD",
  method: "CARD",
  campaign: null,
});
const note = (id: string, date: string) => ({
  id,
  date: new Date(date),
  body: "Hi",
  authorName: null,
});

describe("buildTimeline", () => {
  it("merges donations and notes newest first", () => {
    const items = buildTimeline(
      [donation("d1", "2026-01-10"), donation("d2", "2026-05-01")],
      [note("n1", "2026-03-15")],
    );
    expect(items.map((item) => item.id)).toEqual(["d2", "n1", "d1"]);
    expect(items[1].kind).toBe("note");
  });
});

describe("groupByYear", () => {
  it("groups consecutive items by calendar year", () => {
    const items = buildTimeline(
      [donation("a", "2026-02-01"), donation("b", "2025-11-01")],
      [note("c", "2025-03-01")],
    );
    expect(groupByYear(items).map((group) => [group.year, group.items.length])).toEqual([
      [2026, 1],
      [2025, 2],
    ]);
  });
});
