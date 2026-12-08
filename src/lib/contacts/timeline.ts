/**
 * Merges donations and notes into one newest-first timeline for the contact page.
 */
export type TimelineDonation = {
  kind: "donation";
  id: string;
  date: Date;
  amountCents: number;
  currency: string;
  method: string;
  campaign: string | null;
};

export type TimelineNote = {
  kind: "note";
  id: string;
  date: Date;
  body: string;
  authorName: string | null;
};

export type TimelineItem = TimelineDonation | TimelineNote;

export function buildTimeline(
  donations: readonly Omit<TimelineDonation, "kind">[],
  notes: readonly Omit<TimelineNote, "kind">[],
): TimelineItem[] {
  return [
    ...donations.map((donation) => ({ ...donation, kind: "donation" as const })),
    ...notes.map((note) => ({ ...note, kind: "note" as const })),
  ].sort((a, b) => b.date.getTime() - a.date.getTime() || a.kind.localeCompare(b.kind));
}

/** Groups timeline items by year so the page can show year headings. */
export function groupByYear(
  items: readonly TimelineItem[],
): { year: number; items: TimelineItem[] }[] {
  const groups: { year: number; items: TimelineItem[] }[] = [];
  for (const item of items) {
    const year = item.date.getUTCFullYear();
    const last = groups.at(-1);
    if (last?.year === year) last.items.push(item);
    else groups.push({ year, items: [item] });
  }
  return groups;
}
