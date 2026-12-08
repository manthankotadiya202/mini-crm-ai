import { describe, expect, it, vi } from "vitest";
import type { SummaryInput } from "./input";
import {
  createOpenAiCompatibleProvider,
  providerFromEnv,
  type ModelProvider,
} from "./openai-provider";
import { runInsight } from "./run";

const input: SummaryInput = {
  today: "2026-12-08",
  tags: ["Monthly donor"],
  gifts: [
    { date: "2026-12-01", amountCents: 2500, campaign: null, method: "CARD" },
    { date: "2026-11-01", amountCents: 2500, campaign: "Year-end appeal", method: "CARD" },
  ],
  notes: [{ date: "2026-11-02", text: "Prefers email." }],
};

const good = JSON.stringify({
  summary: "A steady monthly donor who has given $50.00 across two gifts this year.",
  nextStep: "Send a year-end thank-you email.",
  priority: "low",
});

function fakeProvider(responses: (string | Error)[]): ModelProvider & { calls: number } {
  const provider = {
    name: "fake",
    model: "fake-model",
    calls: 0,
    async complete() {
      const next = responses[provider.calls++];
      if (next instanceof Error) throw next;
      return next;
    },
  };
  return provider;
}

const quietLogger = () => ({ info: vi.fn(), warn: vi.fn() });

describe("runInsight", () => {
  it("uses the rules summary when no model is configured", async () => {
    const result = await runInsight(input, null, quietLogger());
    expect(result.source).toBe("RULES");
    expect(result.summary).toContain("Has given 2 times since 2026, $50.00 in total.");
  });

  it("returns validated model output", async () => {
    const result = await runInsight(input, fakeProvider([good]), quietLogger());
    expect(result).toMatchObject({ source: "MODEL", model: "fake-model", priority: "low" });
  });

  it("retries once after invalid output", async () => {
    const provider = fakeProvider(["not json", good]);
    const result = await runInsight(input, provider, quietLogger());
    expect(provider.calls).toBe(2);
    expect(result.source).toBe("MODEL");
  });

  it("falls back to rules after two failures", async () => {
    const provider = fakeProvider([new Error("timeout"), "{}"]);
    const result = await runInsight(input, provider, quietLogger());
    expect(provider.calls).toBe(2);
    expect(result.source).toBe("RULES");
  });

  it("times out a slow model", async () => {
    const slow: ModelProvider = {
      name: "slow",
      model: "slow",
      complete: (_input, signal) =>
        new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason))),
    };
    const result = await runInsight(input, slow, quietLogger(), 20);
    expect(result.source).toBe("RULES");
  });

  it("never logs the input or the output", async () => {
    const logger = quietLogger();
    await runInsight(input, fakeProvider(["Prefers email. not json", good]), logger);
    const logged = JSON.stringify([...logger.info.mock.calls, ...logger.warn.mock.calls]);
    expect(logged).not.toContain("Prefers email");
    expect(logged).not.toContain("monthly donor");
  });
});

describe("createOpenAiCompatibleProvider", () => {
  it("sends only the minimized input and reads the message content", async () => {
    const fetchImpl = vi.fn(async () =>
      Response.json({ choices: [{ message: { content: good } }] }),
    ) as unknown as typeof fetch;
    const provider = createOpenAiCompatibleProvider({
      apiKey: "test-key",
      baseUrl: "https://api.example.test/v1/",
      model: "m",
      fetchImpl,
    });

    await expect(provider.complete(input, AbortSignal.timeout(1000))).resolves.toBe(good);
    const [url, init] = vi.mocked(fetchImpl).mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.example.test/v1/chat/completions");
    const body = JSON.parse(String(init.body));
    expect(body.response_format).toEqual({ type: "json_object" });
    expect(body.messages[1].content).toContain(JSON.stringify(input));
  });

  it("throws on a non-2xx response without exposing the body", async () => {
    const fetchImpl = (async () => new Response("secret echo", { status: 500 })) as typeof fetch;
    const provider = createOpenAiCompatibleProvider({
      apiKey: "k",
      baseUrl: "https://x.test",
      model: "m",
      fetchImpl,
    });
    await expect(provider.complete(input, AbortSignal.timeout(1000))).rejects.toThrow(
      "Model request failed with status 500",
    );
  });
});

describe("providerFromEnv", () => {
  it("is off without a key and requires a model with one", () => {
    expect(providerFromEnv({})).toBeNull();
    expect(() => providerFromEnv({ AI_API_KEY: "k" })).toThrow("AI_MODEL");
    expect(providerFromEnv({ AI_API_KEY: "k", AI_MODEL: "m" })?.model).toBe("m");
  });
});
