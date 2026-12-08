/**
 * Money helpers. Amounts are always integer cents inside the app.
 * Conversion to and from dollars happens only at the UI boundary.
 */

const MAX_CENTS = 100_000_000_00; // $100M: a sanity limit for a single donation

/**
 * Parses user input like "25", "25.5", "1,250.00" or "$40" into integer cents.
 * Uses string parsing instead of floating point maths so "0.1 + 0.2" style errors can't happen.
 * Returns null for anything that is not a positive amount with at most two decimal places.
 */
export function parseDollarsToCents(input: string): number | null {
  const cleaned = input.trim().replace(/^\$/, "").replace(/,/g, "");
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!match) return null;

  const dollars = Number(match[1]);
  const cents = Number((match[2] ?? "").padEnd(2, "0"));
  const total = dollars * 100 + cents;

  if (!Number.isSafeInteger(total) || total <= 0 || total > MAX_CENTS) return null;
  return total;
}

export function formatCents(cents: number, currency = "CAD", locale = "en-CA"): string {
  if (!Number.isInteger(cents)) {
    throw new TypeError(`formatCents expects integer cents, received ${cents}`);
  }
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(cents / 100);
}

/** Sums integer cents. Throws if any value is not an integer so bad data is caught early. */
export function sumCents(values: readonly number[]): number {
  return values.reduce((total, value) => {
    if (!Number.isInteger(value)) {
      throw new TypeError(`sumCents expects integer cents, received ${value}`);
    }
    return total + value;
  }, 0);
}
