import { DONATION_METHOD_LABELS } from "@/lib/contacts/schemas";
import { groupByYear, type TimelineItem } from "@/lib/contacts/timeline";
import { formatDay, formatTimestamp } from "@/lib/format";
import { formatCents } from "@/lib/money";

/**
 * Gifts and notes on one vertical line, newest first, grouped by year.
 * Gifts sit on a filled marker, notes on a hollow one, and each row also says what it is in text.
 */
export function GivingTimeline({ items }: { items: TimelineItem[] }) {
  if (items.length === 0) {
    return (
      <p className="border-line text-ink-muted rounded-md border border-dashed p-6">
        Nothing here yet. Gifts and notes will show up in this timeline.
      </p>
    );
  }

  return (
    <div className="space-y-8">
      {groupByYear(items).map((group) => (
        <section key={group.year} aria-labelledby={`year-${group.year}`}>
          <h3 id={`year-${group.year}`} className="text-ink-muted text-xl">
            {group.year}
          </h3>
          <ol className="border-line mt-3 border-l-2">
            {group.items.map((item) => (
              <li key={`${item.kind}-${item.id}`} className="relative pb-5 pl-6 last:pb-0">
                <span
                  aria-hidden="true"
                  className={`absolute top-1.5 -left-[7px] size-3 rounded-full border-2 ${
                    item.kind === "donation"
                      ? "border-marigold bg-marigold"
                      : "border-evergreen bg-paper"
                  }`}
                />
                {item.kind === "donation" ? (
                  <div>
                    <p className="flex flex-wrap items-baseline gap-x-3">
                      <span className="tabular text-marigold font-serif text-2xl">
                        {formatCents(item.amountCents, item.currency)}
                      </span>
                      <span className="text-ink-muted text-sm">
                        Gift on {formatDay(item.date)} by{" "}
                        {DONATION_METHOD_LABELS[
                          item.method as keyof typeof DONATION_METHOD_LABELS
                        ] ?? item.method}
                      </span>
                    </p>
                    {item.campaign ? <p className="text-sm">{item.campaign}</p> : null}
                  </div>
                ) : (
                  <div>
                    <p className="text-ink-muted text-sm">
                      Note on {formatTimestamp(item.date)}
                      {item.authorName ? ` by ${item.authorName}` : ""}
                    </p>
                    <p className="mt-1 max-w-prose whitespace-pre-line">{item.body}</p>
                  </div>
                )}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
