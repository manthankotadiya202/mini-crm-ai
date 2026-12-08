import { describe, expect, it } from "vitest";
import { contactSchema, donationSchema, fieldErrors, noteSchema, todayIsoDate } from "./schemas";

const validContact = {
  firstName: " Ana ",
  lastName: "Okafor",
  email: " Ana@Example.org ",
  phone: "",
  organization: "",
  city: "Toronto",
};

describe("contactSchema", () => {
  it("trims, lowercases email and turns blanks into null", () => {
    expect(contactSchema.parse(validContact)).toEqual({
      firstName: "Ana",
      lastName: "Okafor",
      email: "ana@example.org",
      phone: null,
      organization: null,
      city: "Toronto",
    });
  });

  it("allows a blank email", () => {
    expect(contactSchema.parse({ ...validContact, email: "" }).email).toBeNull();
  });

  it("reports readable errors per field", () => {
    const result = contactSchema.safeParse({
      ...validContact,
      firstName: " ",
      email: "nope",
      phone: "abc",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(fieldErrors(result.error)).toEqual({
        firstName: "Enter a first name.",
        email: "Enter a valid email address, or leave it blank.",
        phone: "Enter a phone number with digits only, like +1 416 555 0100.",
      });
    }
  });
});

describe("donationSchema", () => {
  const valid = { amount: "125.50", receivedOn: "2026-03-01", method: "CARD", campaign: "" };

  it("converts the amount to integer cents", () => {
    expect(donationSchema.parse(valid)).toEqual({
      amount: 12550,
      receivedOn: "2026-03-01",
      method: "CARD",
      campaign: null,
    });
  });

  it("rejects zero, negative and badly formatted amounts", () => {
    for (const amount of ["0", "-5", "12.345", "ten"]) {
      expect(donationSchema.safeParse({ ...valid, amount }).success).toBe(false);
    }
  });

  it("rejects dates in the future and unknown methods", () => {
    const tomorrow = todayIsoDate(new Date(Date.now() + 2 * 86_400_000));
    expect(donationSchema.safeParse({ ...valid, receivedOn: tomorrow }).success).toBe(false);
    expect(donationSchema.safeParse({ ...valid, method: "CRYPTO" }).success).toBe(false);
  });
});

describe("noteSchema", () => {
  it("requires text and caps length", () => {
    expect(noteSchema.safeParse({ body: "   " }).success).toBe(false);
    expect(noteSchema.safeParse({ body: "x".repeat(2001) }).success).toBe(false);
    expect(noteSchema.parse({ body: " Called back " }).body).toBe("Called back");
  });
});
