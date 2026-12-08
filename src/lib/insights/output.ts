import { z } from "zod";

/**
 * Output validation: whatever the model returns must parse as this exact shape,
 * stay within length limits, and contain no contact details. Anything else is rejected.
 */
export const insightOutputSchema = z
  .object({
    summary: z.string().trim().min(20).max(600),
    nextStep: z.string().trim().min(5).max(200),
    priority: z.enum(["low", "medium", "high"]),
  })
  .strict();

export type InsightOutput = z.infer<typeof insightOutputSchema>;

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE = /(?:\+?\d[\s.()-]*){7,}\d/;
const URL = /https?:\/\/|www\./i;

export class InvalidInsightError extends Error {
  constructor(reason: string) {
    super(`Model output rejected: ${reason}`);
    this.name = "InvalidInsightError";
  }
}

/** Pulls the first JSON object out of the text (models sometimes wrap JSON in code fences). */
function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) throw new InvalidInsightError("no JSON object found");
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    throw new InvalidInsightError("JSON did not parse");
  }
}

export function parseInsightOutput(text: string): InsightOutput {
  const parsed = insightOutputSchema.safeParse(extractJson(text));
  if (!parsed.success) {
    throw new InvalidInsightError(
      parsed.error.issues.map((issue) => issue.path.join(".") || issue.message).join(", "),
    );
  }
  const combined = `${parsed.data.summary} ${parsed.data.nextStep}`;
  if (EMAIL.test(combined) || PHONE.test(combined))
    throw new InvalidInsightError("contains contact details");
  if (URL.test(combined)) throw new InvalidInsightError("contains a link");
  return parsed.data;
}
