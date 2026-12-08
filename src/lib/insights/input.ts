import { createHash } from "node:crypto";
import { redactText } from "@/lib/redact";

/**
 * Data minimization: the only data that ever leaves the app for the language model.
 * No name, email, phone, organization or city. Notes are scrubbed of contact details and
 * of the contact's own name, trimmed, and capped in number and length.
 */

export const MAX_NOTES = 10;
export const MAX_NOTE_CHARS = 500;
export const MAX_GIFTS = 50;

export type SummaryInput = {
  today: string;
  tags: string[];
  gifts: { date: string; amountCents: number; campaign: string | null; method: string }[];
  notes: { date: string; text: string }[];
};

type SourceContact = {
  firstName: string;
  lastName: string;
  tags: { name: string }[];
  donations: { receivedOn: Date; amountCents: number; campaign: string | null; method: string }[];
  notes: { createdAt: Date; body: string }[];
};

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Replaces the contact's own first and last name with a neutral placeholder. */
export function removeNames(text: string, names: string[]): string {
  return names
    .filter((name) => name.trim().length >= 2)
    .reduce(
      (result, name) =>
        result.replace(new RegExp(`\\b${escapeRegExp(name.trim())}\\b`, "gi"), "the contact"),
      text,
    );
}

export function buildSummaryInput(contact: SourceContact, now = new Date()): SummaryInput {
  const names = [contact.firstName, contact.lastName];
  return {
    today: now.toISOString().slice(0, 10),
    tags: contact.tags.map((tag) => tag.name).sort(),
    gifts: [...contact.donations]
      .sort((a, b) => b.receivedOn.getTime() - a.receivedOn.getTime())
      .slice(0, MAX_GIFTS)
      .map((gift) => ({
        date: gift.receivedOn.toISOString().slice(0, 10),
        amountCents: gift.amountCents,
        campaign: gift.campaign,
        method: gift.method,
      })),
    notes: [...contact.notes]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, MAX_NOTES)
      .map((note) => ({
        date: note.createdAt.toISOString().slice(0, 10),
        text: removeNames(redactText(note.body), names).slice(0, MAX_NOTE_CHARS).trim(),
      })),
  };
}

/**
 * Stable hash of the input (without today's date) so a summary is only regenerated
 * when the giving history, notes or tags actually changed.
 */
export function hashSummaryInput(input: SummaryInput): string {
  const { today: _today, ...stable } = input;
  return createHash("sha256").update(JSON.stringify(stable)).digest("hex");
}
