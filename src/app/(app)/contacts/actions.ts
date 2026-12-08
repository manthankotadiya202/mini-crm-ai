"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import type { FormState } from "@/components/form";
import { ForbiddenError, requirePermission } from "@/lib/auth/session";
import {
  contactSchema,
  donationSchema,
  fieldErrors,
  noteSchema,
  tagNameSchema,
} from "@/lib/contacts/schemas";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import type { Permission } from "@/lib/auth/permissions";

const NO_PERMISSION: FormState = { message: "Only admins can make changes." };

function valuesOf(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of formData) {
    if (typeof value === "string" && !key.startsWith("$")) values[key] = value;
  }
  return values;
}

function isUniqueEmailError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

/** Runs the permission check and turns a ForbiddenError into a form message. */
async function authorize(permission: Permission) {
  try {
    return await requirePermission(permission);
  } catch (error) {
    if (error instanceof ForbiddenError) return null;
    throw error;
  }
}

function afterContactChange(contactId?: string) {
  revalidatePath("/contacts");
  revalidatePath("/dashboard");
  if (contactId) revalidatePath(`/contacts/${contactId}`);
}

export async function createContact(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await authorize("contacts:write");
  if (!user) return NO_PERMISSION;

  const parsed = contactSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: valuesOf(formData) };

  let contactId: string;
  try {
    const contact = await db.contact.create({ data: parsed.data, select: { id: true } });
    contactId = contact.id;
  } catch (error) {
    if (isUniqueEmailError(error)) {
      return {
        errors: { email: "Another contact already uses this email." },
        values: valuesOf(formData),
      };
    }
    throw error;
  }

  logger.info("Contact created", { contactId, userId: user.id });
  afterContactChange();
  redirect(`/contacts/${contactId}`);
}

export async function updateContact(
  contactId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await authorize("contacts:write");
  if (!user) return NO_PERMISSION;

  const parsed = contactSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: valuesOf(formData) };

  try {
    await db.contact.update({ where: { id: contactId }, data: parsed.data });
  } catch (error) {
    if (isUniqueEmailError(error)) {
      return {
        errors: { email: "Another contact already uses this email." },
        values: valuesOf(formData),
      };
    }
    throw error;
  }

  logger.info("Contact updated", { contactId, userId: user.id });
  afterContactChange(contactId);
  redirect(`/contacts/${contactId}`);
}

export async function setContactArchived(contactId: string, archived: boolean): Promise<void> {
  const user = await requirePermission("contacts:write");
  await db.contact.update({
    where: { id: contactId },
    data: { archivedAt: archived ? new Date() : null },
  });
  logger.info(archived ? "Contact archived" : "Contact restored", { contactId, userId: user.id });
  afterContactChange(contactId);
  refresh();
}

export async function addDonation(
  contactId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await authorize("donations:write");
  if (!user) return NO_PERMISSION;

  const parsed = donationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: valuesOf(formData) };

  const { amount, receivedOn, method, campaign } = parsed.data;
  await db.donation.create({
    data: {
      contactId,
      amountCents: amount,
      receivedOn: new Date(`${receivedOn}T00:00:00.000Z`),
      method,
      campaign,
    },
  });

  logger.info("Donation recorded", { contactId, userId: user.id, amountCents: amount });
  afterContactChange(contactId);
  refresh();
  return { ok: true, message: "Donation recorded." };
}

export async function addNote(
  contactId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await authorize("notes:write");
  if (!user) return NO_PERMISSION;

  const parsed = noteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: valuesOf(formData) };

  await db.note.create({ data: { contactId, authorId: user.id, body: parsed.data.body } });

  logger.info("Note added", { contactId, userId: user.id });
  afterContactChange(contactId);
  refresh();
  return { ok: true, message: "Note added." };
}

export async function updateContactTags(
  contactId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await authorize("tags:write");
  if (!user) return NO_PERMISSION;

  const tagIds = formData.getAll("tagIds").map(String);
  const newTagRaw = String(formData.get("newTag") ?? "");
  let newTagName: string | null = null;
  if (newTagRaw.trim() !== "") {
    const parsed = tagNameSchema.safeParse(newTagRaw);
    if (!parsed.success) {
      return { errors: { newTag: parsed.error.issues[0].message }, values: valuesOf(formData) };
    }
    newTagName = parsed.data;
  }

  await db.$transaction(async (tx) => {
    if (newTagName) {
      const tag = await tx.tag.upsert({
        where: { name: newTagName },
        update: {},
        create: { name: newTagName },
      });
      tagIds.push(tag.id);
    }
    await tx.contactTag.deleteMany({ where: { contactId } });
    await tx.contactTag.createMany({
      data: [...new Set(tagIds)].map((tagId) => ({ contactId, tagId })),
      skipDuplicates: true,
    });
  });

  logger.info("Contact tags updated", { contactId, userId: user.id, tagCount: tagIds.length });
  afterContactChange(contactId);
  refresh();
  return { ok: true, message: "Tags saved." };
}
