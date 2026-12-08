import { describe, expect, it } from "vitest";
import {
  buildSummaryInput,
  hashSummaryInput,
  MAX_NOTE_CHARS,
  MAX_NOTES,
  removeNames,
} from "./input";

const contact = {
  firstName: "Amara",
  lastName: "Okafor",
  email: "amara@example.org",
  phone: "+1 416 555 0100",
  organization: "Harbour Credit Union",
  city: "Toronto",
  tags: [{ name: "Volunteer" }, { name: "Board" }],
  donations: [
    {
      receivedOn: new Date("2026-01-05T00:00:00Z"),
      amountCents: 5000,
      campaign: null,
      method: "CARD",
    },
    {
      receivedOn: new Date("2026-06-01T00:00:00Z"),
      amountCents: 25000,
      campaign: "Gala 2026",
      method: "CHEQUE",
    },
  ],
  notes: [
    {
      createdAt: new Date("2026-06-02T15:00:00Z"),
      body: "Amara called from 416-555-0100, email amara@example.org. OKAFOR family wants a receipt.",
    },
  ],
};

describe("buildSummaryInput", () => {
  const input = buildSummaryInput(contact, new Date("2026-12-08T00:00:00Z"));
  const serialized = JSON.stringify(input);

  it("never includes name, email, phone, organization or city", () => {
    for (const value of [
      "Amara",
      "Okafor",
      "OKAFOR",
      "amara@example.org",
      "416",
      "Harbour",
      "Toronto",
    ]) {
      expect(serialized).not.toContain(value);
    }
  });

  it("keeps what the summary needs: gifts newest first, tags and scrubbed notes", () => {
    expect(input.gifts.map((gift) => gift.amountCents)).toEqual([25000, 5000]);
    expect(input.tags).toEqual(["Board", "Volunteer"]);
    expect(input.notes[0].text).toBe(
      "the contact called from [phone], email [email]. the contact family wants a receipt.",
    );
  });

  it("caps the number and length of notes", () => {
    const many = {
      ...contact,
      notes: Array.from({ length: 15 }, (_, i) => ({
        createdAt: new Date(Date.UTC(2026, 0, i + 1)),
        body: "x".repeat(900),
      })),
    };
    const result = buildSummaryInput(many);
    expect(result.notes).toHaveLength(MAX_NOTES);
    expect(result.notes[0].text.length).toBe(MAX_NOTE_CHARS);
  });
});

describe("removeNames", () => {
  it("only replaces whole words and ignores one-letter names", () => {
    expect(removeNames("Ben said Benefit night was great", ["Ben", "A"])).toBe(
      "the contact said Benefit night was great",
    );
  });
});

describe("hashSummaryInput", () => {
  it("ignores today's date but changes when the data changes", () => {
    const a = buildSummaryInput(contact, new Date("2026-12-01"));
    const b = buildSummaryInput(contact, new Date("2026-12-08"));
    expect(hashSummaryInput(a)).toBe(hashSummaryInput(b));
    const changed = buildSummaryInput({ ...contact, tags: [] }, new Date("2026-12-08"));
    expect(hashSummaryInput(changed)).not.toBe(hashSummaryInput(b));
  });
});
