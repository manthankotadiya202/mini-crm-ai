import { z } from "zod";
import { DonationMethod } from "@/generated/prisma/enums";
import { parseDollarsToCents } from "@/lib/money";

/** Turns an empty form field into null so optional columns stay NULL, not "". */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use ${max} characters or fewer.`)
    .transform((value) => (value === "" ? null : value));

export const contactSchema = z.object({
  firstName: z.string().trim().min(1, "Enter a first name.").max(80, "Use 80 characters or fewer."),
  lastName: z.string().trim().min(1, "Enter a last name.").max(80, "Use 80 characters or fewer."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .refine((value) => value === "" || z.email().safeParse(value).success, {
      message: "Enter a valid email address, or leave it blank.",
    })
    .transform((value) => (value === "" ? null : value)),
  phone: optionalText(30).refine((value) => value === null || /^[+\d][\d\s().-]{6,}$/.test(value), {
    message: "Enter a phone number with digits only, like +1 416 555 0100.",
  }),
  organization: optionalText(120),
  city: optionalText(80),
});

export type ContactInput = z.infer<typeof contactSchema>;

/** Today's date as YYYY-MM-DD in UTC. Exported for tests. */
export function todayIsoDate(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export const donationSchema = z.object({
  amount: z.string().transform((value, ctx) => {
    const cents = parseDollarsToCents(value);
    if (cents === null) {
      ctx.addIssue({ code: "custom", message: "Enter an amount like 25 or 25.50." });
      return z.NEVER;
    }
    return cents;
  }),
  receivedOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter the date the gift was received.")
    .refine((value) => !Number.isNaN(Date.parse(value)), "Enter a real date.")
    .refine((value) => value <= todayIsoDate(), "The date can't be in the future."),
  method: z.enum(DonationMethod, { message: "Choose how the gift was made." }),
  campaign: optionalText(80),
});

export type DonationInput = z.infer<typeof donationSchema>;

export const noteSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Write a note first.")
    .max(2000, "Keep notes under 2,000 characters."),
});

export const tagNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a tag name.")
  .max(40, "Use 40 characters or fewer.");

export const DONATION_METHOD_LABELS: Record<DonationMethod, string> = {
  CARD: "Card",
  CHEQUE: "Cheque",
  CASH: "Cash",
  BANK_TRANSFER: "Bank transfer",
  OTHER: "Other",
};

/** Flattens Zod errors into `{ field: "first message" }` for forms. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    result[key] ??= issue.message;
  }
  return result;
}
