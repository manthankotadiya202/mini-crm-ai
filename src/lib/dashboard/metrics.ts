/**
 * Pure dashboard calculations. Kept free of database code so they are easy to unit test.
 * All money values are integer cents.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

export type MonthTotal = { month: string; label: string; totalCents: number; giftCount: number };

/** YYYY-MM for a date, in UTC (donation dates are stored as UTC midnight). */
export function monthKey(date: Date): string {
  return date.toISOString().slice(0, 7);
}

/** Returns the last `count` calendar months, oldest first, with zero for months that had no gifts. */
export function fillMonths(
  rows: readonly { month: Date; totalCents: number; giftCount: number }[],
  now: Date,
  count = 12,
): MonthTotal[] {
  const byMonth = new Map(rows.map((row) => [monthKey(row.month), row]));
  const result: MonthTotal[] = [];
  for (let offset = count - 1; offset >= 0; offset--) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
    const key = monthKey(date);
    const row = byMonth.get(key);
    result.push({
      month: key,
      label: new Intl.DateTimeFormat("en-CA", { month: "short", timeZone: "UTC" }).format(date),
      totalCents: row?.totalCents ?? 0,
      giftCount: row?.giftCount ?? 0,
    });
  }
  return result;
}

/** Percentage change, rounded to a whole number. Null when there is nothing to compare against. */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export type DonorStats = {
  contactId: string;
  name: string;
  giftCount: number;
  firstGiftOn: Date | null;
  lastGiftOn: Date | null;
  last12MonthsCents: number;
  lastNoteAt: Date | null;
};

export type FollowUpReason = "lapsed" | "thank-major" | "welcome-new";

export type FollowUp = {
  contactId: string;
  name: string;
  reason: FollowUpReason;
  detail: string;
  priority: number;
};

export const MAJOR_DONOR_CENTS = 100_000; // $1,000 in the last 12 months

function daysBetween(later: Date, earlier: Date): number {
  return Math.floor((later.getTime() - earlier.getTime()) / DAY_MS);
}

/**
 * Rule-based follow-up suggestions. Each contact gets at most one reason, highest priority first:
 * 1. A major donor (>= $1,000 in 12 months) with no note in the last 90 days: say thank you.
 * 2. A first-time donor in the last 30 days: send a welcome.
 * 3. A lapsed donor whose last gift was 12 to 24 months ago: try to re-engage.
 */
export function suggestFollowUps(donors: readonly DonorStats[], now: Date, limit = 8): FollowUp[] {
  const suggestions: FollowUp[] = [];

  for (const donor of donors) {
    if (!donor.lastGiftOn) continue;
    const daysSinceGift = daysBetween(now, donor.lastGiftOn);
    const daysSinceNote = donor.lastNoteAt ? daysBetween(now, donor.lastNoteAt) : Infinity;

    if (donor.last12MonthsCents >= MAJOR_DONOR_CENTS && daysSinceNote > 90) {
      suggestions.push({
        contactId: donor.contactId,
        name: donor.name,
        reason: "thank-major",
        detail: "Major donor with no contact logged in the last 90 days",
        priority: 3,
      });
    } else if (
      donor.giftCount === 1 &&
      donor.firstGiftOn &&
      daysBetween(now, donor.firstGiftOn) <= 30
    ) {
      suggestions.push({
        contactId: donor.contactId,
        name: donor.name,
        reason: "welcome-new",
        detail: "Gave for the first time this month",
        priority: 2,
      });
    } else if (daysSinceGift >= 365 && daysSinceGift <= 730) {
      const months = Math.floor(daysSinceGift / 30.44);
      suggestions.push({
        contactId: donor.contactId,
        name: donor.name,
        reason: "lapsed",
        detail: `Last gift was ${months} months ago`,
        priority: 1,
      });
    }
  }

  return suggestions
    .sort((a, b) => b.priority - a.priority || a.name.localeCompare(b.name))
    .slice(0, limit);
}

export const FOLLOW_UP_LABELS: Record<FollowUpReason, string> = {
  "thank-major": "Say thank you",
  "welcome-new": "Welcome",
  lapsed: "Re-engage",
};
