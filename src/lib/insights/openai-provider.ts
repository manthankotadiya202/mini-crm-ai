import type { SummaryInput } from "./input";
import { buildUserPrompt, SYSTEM_PROMPT } from "./prompt";

export type ModelProvider = {
  name: string;
  model: string;
  complete(input: SummaryInput, signal: AbortSignal): Promise<string>;
};

/**
 * Calls any OpenAI-compatible chat completions endpoint (OpenAI, Azure OpenAI, local servers).
 * Only the minimized SummaryInput is sent. Requests are not stored by the app.
 */
export function createOpenAiCompatibleProvider(options: {
  apiKey: string;
  baseUrl: string;
  model: string;
  fetchImpl?: typeof fetch;
}): ModelProvider {
  const fetchImpl = options.fetchImpl ?? fetch;
  return {
    name: "openai-compatible",
    model: options.model,
    async complete(input, signal) {
      const response = await fetchImpl(`${options.baseUrl.replace(/\/$/, "")}/chat/completions`, {
        method: "POST",
        signal,
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${options.apiKey}`,
        },
        body: JSON.stringify({
          model: options.model,
          temperature: 0.2,
          max_tokens: 400,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: buildUserPrompt(input) },
          ],
        }),
      });

      if (!response.ok) {
        // Status only: the response body could echo the request.
        throw new Error(`Model request failed with status ${response.status}`);
      }
      const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
      const content = data.choices?.[0]?.message?.content;
      if (typeof content !== "string") throw new Error("Model response had no content");
      return content;
    },
  };
}

/** Builds the provider from env vars, or returns null when no model is configured. */
export function providerFromEnv(
  env: Record<string, string | undefined> = process.env,
): ModelProvider | null {
  const apiKey = env.AI_API_KEY;
  if (!apiKey) return null;
  const model = env.AI_MODEL;
  if (!model) throw new Error("AI_MODEL must be set when AI_API_KEY is set");
  return createOpenAiCompatibleProvider({
    apiKey,
    model,
    baseUrl: env.AI_BASE_URL || "https://api.openai.com/v1",
  });
}
