import { formatCents, sumCents } from "@/lib/money";
import { CHART } from "./chart-tokens";

/**
 * Horizontal bars for giving by campaign. Every bar carries its value at the tip,
 * and the share of the total sits in the row's accessible name and a native tooltip.
 */
export function CampaignBars({ rows }: { rows: { label: string; totalCents: number }[] }) {
  if (rows.length === 0) {
    return <p className="text-ink-muted">No gifts in the last 12 months yet.</p>;
  }
  const max = Math.max(...rows.map((row) => row.totalCents));
  const total = sumCents(rows.map((row) => row.totalCents));

  return (
    <ul className="space-y-3">
      {rows.map((row) => {
        const share = Math.round((row.totalCents / total) * 100);
        return (
          <li key={row.label} title={`${row.label}: ${share}% of the 12-month total`}>
            <p className="text-sm">{row.label}</p>
            <div className="mt-1 flex items-center gap-2">
              <div
                className="h-5 max-h-6 rounded-r-[4px]"
                style={{
                  width: `${Math.max(1, (row.totalCents / max) * 80)}%`,
                  background: CHART.series,
                }}
                aria-hidden="true"
              />
              <span className="tabular text-sm font-medium whitespace-nowrap">
                {formatCents(row.totalCents)}
                <span className="sr-only">, {share}% of the total</span>
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
