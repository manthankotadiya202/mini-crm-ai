import "server-only";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { buildSummaryInput, hashSummaryInput } from "./input";
import { providerFromEnv } from "./openai-provider";
import { runInsight } from "./run";

export async function getSavedInsight(contactId: string) {
  return db.contactInsight.findUnique({ where: { contactId } });
}

/**
 * Generates (or reuses) the summary for one contact.
 * If the history hasn't changed since the last model-written summary, the saved one is reused,
 * which saves cost and keeps the text stable.
 */
export async function generateInsight(contactId: string) {
  const contact = await db.contact.findUnique({
    where: { id: contactId },
    select: {
      firstName: true,
      lastName: true,
      tags: { select: { tag: { select: { name: true } } } },
      donations: { select: { receivedOn: true, amountCents: true, campaign: true, method: true } },
      notes: { select: { createdAt: true, body: true } },
    },
  });
  if (!contact) return null;

  const input = buildSummaryInput({ ...contact, tags: contact.tags.map(({ tag }) => tag) });
  const inputHash = hashSummaryInput(input);

  const existing = await getSavedInsight(contactId);
  if (existing && existing.inputHash === inputHash && existing.source === "MODEL") {
    logger.info("Insight reused", { contactId });
    return { insight: existing, reused: true };
  }

  const result = await runInsight(input, providerFromEnv(), logger);
  const data = {
    summary: result.summary,
    nextStep: result.nextStep,
    priority: result.priority.toUpperCase() as "LOW" | "MEDIUM" | "HIGH",
    source: result.source,
    model: result.model,
    inputHash,
  };
  const insight = await db.contactInsight.upsert({
    where: { contactId },
    update: data,
    create: { contactId, ...data },
  });
  return { insight, reused: false };
}
