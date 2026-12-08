import { formatDay } from "@/lib/format";
import { formatCents, sumCents } from "@/lib/money";
import type { SummaryInput } from "./input";
import type { InsightOutput } from "./output";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Deterministic summary built from the same minimized input.
 * Used when no model is configured, and as the fallback when the model fails or returns bad output.
 */
export function rulesSummary(input: SummaryInput): InsightOutput {
  const { gifts } = input;
  const today = new Date(`${input.today}T00:00:00Z`);

  if (gifts.length === 0) {
    return {
      summary: `No gifts recorded yet.${input.notes.length ? ` There ${input.notes.length === 1 ? "is 1 note" : `are ${input.notes.length} notes`} on file.` : ""}`,
      nextStep: "Introduce the organization and invite them to a first gift or event.",
      priority: "low",
    };
  }

  const total = sumCents(gifts.map((gift) => gift.amountCents));
  const latest = gifts[0];
  const latestDate = new Date(`${latest.date}T00:00:00Z`);
  const firstYear = gifts.at(-1)!.date.slice(0, 4);
  const daysSince = Math.floor((today.getTime() - latestDate.getTime()) / DAY_MS);
  const lastYearCents = sumCents(
    gifts
      .filter((gift) => today.getTime() - Date.parse(`${gift.date}T00:00:00Z`) <= 365 * DAY_MS)
      .map((g) => g.amountCents),
  );
  const isMonthly = input.tags.includes("Monthly donor");

  const parts = [
    `Has given ${gifts.length} ${gifts.length === 1 ? "time" : "times"} since ${firstYear}, ${formatCents(total)} in total.`,
    `Most recent gift: ${formatCents(latest.amountCents)} on ${formatDay(latestDate)}${latest.campaign ? ` (${latest.campaign})` : ""}.`,
  ];
  if (isMonthly) parts.push("Tagged as a monthly donor.");

  let nextStep = "Send a short update on what their support made possible.";
  let priority: InsightOutput["priority"] = "low";
  if (lastYearCents >= 100_000) {
    nextStep = "Call to thank them personally for their support this year.";
    priority = "high";
  } else if (daysSince > 365) {
    nextStep = "Reach out to reconnect and share what's new since their last gift.";
    priority = "medium";
  } else if (gifts.length === 1 && daysSince <= 30) {
    nextStep = "Send a welcome message thanking them for their first gift.";
    priority = "medium";
  }

  return { summary: parts.join(" "), nextStep, priority };
}
