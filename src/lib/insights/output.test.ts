import { describe, expect, it } from "vitest";
import { InvalidInsightError, parseInsightOutput } from "./output";

const valid = {
  summary: "Gives twice a year, mostly to the spring appeal. Total giving is $300.00.",
  nextStep: "Send a thank-you card before the spring appeal.",
  priority: "medium",
};

describe("parseInsightOutput", () => {
  it("accepts valid JSON, including inside a code fence", () => {
    expect(parseInsightOutput(JSON.stringify(valid))).toEqual(valid);
    expect(parseInsightOutput("```json\n" + JSON.stringify(valid) + "\n```")).toEqual(valid);
  });

  it.each([
    ["not JSON", "Sure! Here is a summary."],
    ["wrong priority", JSON.stringify({ ...valid, priority: "urgent" })],
    ["extra keys", JSON.stringify({ ...valid, email: "x" })],
    ["too long", JSON.stringify({ ...valid, summary: "a".repeat(601) })],
    ["missing field", JSON.stringify({ summary: valid.summary, priority: "low" })],
  ])("rejects %s", (_label, text) => {
    expect(() => parseInsightOutput(text)).toThrow(InvalidInsightError);
  });

  it("rejects output that leaks contact details or links", () => {
    for (const leak of ["Email them at a@b.co", "Call 416-555-0100", "See https://x.example"]) {
      expect(() => parseInsightOutput(JSON.stringify({ ...valid, nextStep: leak }))).toThrow(
        InvalidInsightError,
      );
    }
  });
});
