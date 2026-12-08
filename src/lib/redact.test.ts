import { describe, expect, it } from "vitest";
import { redactText, redactValue } from "./redact";

describe("redactText", () => {
  it("removes email addresses and phone numbers", () => {
    expect(redactText("Reach me at jane.doe@example.org or +1 (416) 555-0199.")).toBe(
      "Reach me at [email] or [phone].",
    );
  });

  it("leaves short numbers like amounts and years alone", () => {
    expect(redactText("Gave $250 in 2026")).toBe("Gave $250 in 2026");
  });
});

describe("redactValue", () => {
  it("redacts sensitive keys at any depth and scrubs free text", () => {
    const result = redactValue({
      contactId: "c_123",
      email: "a@b.co",
      details: { firstName: "Ana", message: "call 416-555-0101" },
    });
    expect(result).toEqual({
      contactId: "c_123",
      email: "[redacted]",
      details: { firstName: "[redacted]", message: "call [phone]" },
    });
  });

  it("keeps only the name and scrubbed message of errors", () => {
    expect(redactValue(new Error("No user a@b.co"))).toEqual({
      name: "Error",
      message: "No user [email]",
    });
  });
});
