/**
 * Removes personal data before anything is logged or sent outside the app.
 * Used by the logger and by the insights feature.
 */

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
// Phone numbers: 7+ digits with optional +, spaces, dots, dashes or brackets.
const PHONE = /(?:\+?\d[\s.()-]*){7,}\d/g;

/** Field names whose values are always personal and should never be logged. */
const SENSITIVE_KEYS = new Set([
  "email",
  "phone",
  "firstname",
  "lastname",
  "name",
  "password",
  "passwordhash",
  "token",
  "body",
  "note",
  "notes",
  "address",
  "city",
]);

export function redactText(text: string): string {
  return text.replace(EMAIL, "[email]").replace(PHONE, "[phone]");
}

export function redactValue(value: unknown, depth = 0): unknown {
  if (depth > 5) return "[truncated]";
  if (typeof value === "string") return redactText(value);
  if (Array.isArray(value)) return value.map((item) => redactValue(item, depth + 1));
  if (value instanceof Error) return { name: value.name, message: redactText(value.message) };
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        SENSITIVE_KEYS.has(key.toLowerCase()) ? "[redacted]" : redactValue(item, depth + 1),
      ]),
    );
  }
  return value;
}
