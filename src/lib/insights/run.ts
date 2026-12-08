import type { SummaryInput } from "./input";
import type { ModelProvider } from "./openai-provider";
import { parseInsightOutput, type InsightOutput } from "./output";
import { rulesSummary } from "./rules-provider";

export type InsightResult = InsightOutput & { source: "MODEL" | "RULES"; model: string | null };

type Logger = {
  info: (message: string, context?: Record<string, unknown>) => void;
  warn: (message: string, context?: Record<string, unknown>) => void;
};

export const MODEL_TIMEOUT_MS = 15_000;
export const MAX_ATTEMPTS = 2;

/**
 * Asks the model for a summary with guardrails:
 * - a timeout on every attempt
 * - strict output validation, with one retry
 * - a rules-based fallback, so the feature never breaks the page
 * Logs record only outcome, timing and attempt counts. Never the prompt or the output.
 */
export async function runInsight(
  input: SummaryInput,
  provider: ModelProvider | null,
  logger: Logger,
  timeoutMs = MODEL_TIMEOUT_MS,
): Promise<InsightResult> {
  if (!provider) {
    return { ...rulesSummary(input), source: "RULES", model: null };
  }

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const started = Date.now();
    try {
      const text = await provider.complete(input, AbortSignal.timeout(timeoutMs));
      const output = parseInsightOutput(text);
      logger.info("Insight generated", {
        provider: provider.name,
        attempt,
        ms: Date.now() - started,
      });
      return { ...output, source: "MODEL", model: provider.model };
    } catch (error) {
      logger.warn("Insight attempt failed", {
        provider: provider.name,
        attempt,
        ms: Date.now() - started,
        errorName: error instanceof Error ? error.name : "Unknown",
      });
    }
  }

  logger.warn("Insight fell back to rules", { provider: provider.name });
  return { ...rulesSummary(input), source: "RULES", model: null };
}
