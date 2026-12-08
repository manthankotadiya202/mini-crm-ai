import type { ContactInsight } from "@/generated/prisma/client";
import { formatTimestamp } from "@/lib/format";
import { generateSummary } from "@/app/(app)/contacts/insight-actions";
import { InsightButton } from "./insight-button";

const PRIORITY_LABEL = {
  HIGH: "High priority",
  MEDIUM: "Medium priority",
  LOW: "Low priority",
} as const;

export function InsightPanel({
  contactId,
  insight,
}: {
  contactId: string;
  insight: ContactInsight | null;
}) {
  return (
    <section
      aria-labelledby="insight-heading"
      className="border-line bg-surface rounded-md border p-5"
    >
      <h2 id="insight-heading" className="text-xl">
        AI summary
      </h2>
      {insight ? (
        <div className="mt-3 space-y-3">
          <p className="text-evergreen text-sm font-medium">{PRIORITY_LABEL[insight.priority]}</p>
          <p>{insight.summary}</p>
          <div>
            <p className="text-ink-muted text-sm">Suggested next step</p>
            <p>{insight.nextStep}</p>
          </div>
          <p className="text-ink-muted text-xs">
            {insight.source === "MODEL"
              ? `Written by a language model (${insight.model}) from giving history and notes. Check it before acting on it.`
              : "Built from giving history using fixed rules."}{" "}
            Updated {formatTimestamp(insight.updatedAt)}.
          </p>
        </div>
      ) : (
        <p className="text-ink-muted mt-3">
          Get a short summary of this person&apos;s giving and a suggested next step. Names and
          contact details are never sent.
        </p>
      )}
      <InsightButton action={generateSummary.bind(null, contactId)} hasInsight={insight !== null} />
    </section>
  );
}
