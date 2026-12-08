import { describe, expect, it } from "vitest";
import { fillMonths, percentChange, suggestFollowUps, type DonorStats } from "./metrics";

const NOW = new Date("2026-12-08T12:00:00Z");
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 86_400_000);

describe("fillMonths", () => {
  it("returns 12 months oldest first and fills gaps with zero", () => {
    const months = fillMonths(
      [{ month: new Date("2026-12-01T00:00:00Z"), totalCents: 5000, giftCount: 2 }],
      NOW,
    );
    expect(months).toHaveLength(12);
    expect(months[0]).toMatchObject({ month: "2026-01", label: "Jan", totalCents: 0 });
    expect(months[11]).toMatchObject({ month: "2026-12", totalCents: 5000, giftCount: 2 });
  });

  it("crosses year boundaries", () => {
    const months = fillMonths([], new Date("2026-02-15T00:00:00Z"), 3);
    expect(months.map((m) => m.month)).toEqual(["2025-12", "2026-01", "2026-02"]);
  });
});

describe("percentChange", () => {
  it("rounds and handles a zero baseline", () => {
    expect(percentChange(150, 100)).toBe(50);
    expect(percentChange(90, 120)).toBe(-25);
    expect(percentChange(10, 0)).toBeNull();
  });
});

describe("suggestFollowUps", () => {
  const base: DonorStats = {
    contactId: "c",
    name: "Base",
    giftCount: 3,
    firstGiftOn: daysAgo(900),
    lastGiftOn: daysAgo(10),
    last12MonthsCents: 5000,
    lastNoteAt: null,
  };

  it("asks to thank major donors who haven't been contacted in 90 days", () => {
    const [suggestion] = suggestFollowUps(
      [{ ...base, last12MonthsCents: 150_000, lastNoteAt: daysAgo(120) }],
      NOW,
    );
    expect(suggestion.reason).toBe("thank-major");
  });

  it("skips major donors with a recent note", () => {
    expect(
      suggestFollowUps([{ ...base, last12MonthsCents: 150_000, lastNoteAt: daysAgo(5) }], NOW),
    ).toEqual([]);
  });

  it("welcomes first-time donors from the last 30 days", () => {
    const [suggestion] = suggestFollowUps(
      [{ ...base, giftCount: 1, firstGiftOn: daysAgo(3), lastGiftOn: daysAgo(3) }],
      NOW,
    );
    expect(suggestion.reason).toBe("welcome-new");
  });

  it("flags donors who lapsed 12 to 24 months ago, but not older ones", () => {
    const result = suggestFollowUps(
      [
        { ...base, contactId: "a", name: "A", lastGiftOn: daysAgo(400) },
        { ...base, contactId: "b", name: "B", lastGiftOn: daysAgo(800) },
      ],
      NOW,
    );
    expect(result).toEqual([
      expect.objectContaining({
        contactId: "a",
        reason: "lapsed",
        detail: "Last gift was 13 months ago",
      }),
    ]);
  });

  it("sorts by priority, then name, and respects the limit", () => {
    const result = suggestFollowUps(
      [
        { ...base, contactId: "1", name: "Zed", lastGiftOn: daysAgo(400) },
        { ...base, contactId: "2", name: "Amy", lastGiftOn: daysAgo(400) },
        { ...base, contactId: "3", name: "Major", last12MonthsCents: 200_000 },
      ],
      NOW,
      2,
    );
    expect(result.map((r) => r.name)).toEqual(["Major", "Amy"]);
  });
});
