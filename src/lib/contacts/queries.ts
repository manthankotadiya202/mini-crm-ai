import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

export const PAGE_SIZE = 25;

export type ContactFilters = {
  query?: string;
  tag?: string;
  includeArchived?: boolean;
  page?: number;
};

export async function listContacts({
  query,
  tag,
  includeArchived = false,
  page = 1,
}: ContactFilters) {
  const where: Prisma.ContactWhereInput = {
    ...(includeArchived ? {} : { archivedAt: null }),
    ...(tag ? { tags: { some: { tag: { name: tag } } } } : {}),
    ...(query
      ? {
          OR: [
            { firstName: { contains: query, mode: "insensitive" } },
            { lastName: { contains: query, mode: "insensitive" } },
            { email: { contains: query, mode: "insensitive" } },
            { organization: { contains: query, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [total, contacts] = await Promise.all([
    db.contact.count({ where }),
    db.contact.findMany({
      where,
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        organization: true,
        city: true,
        archivedAt: true,
        tags: { select: { tag: { select: { name: true } } }, orderBy: { tag: { name: "asc" } } },
      },
    }),
  ]);

  // One grouped query for the whole page instead of one query per contact.
  const giving = await db.donation.groupBy({
    by: ["contactId"],
    where: { contactId: { in: contacts.map((contact) => contact.id) } },
    _sum: { amountCents: true },
    _max: { receivedOn: true },
  });
  const givingByContact = new Map(giving.map((row) => [row.contactId, row]));

  return {
    total,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    contacts: contacts.map((contact) => ({
      ...contact,
      tags: contact.tags.map(({ tag }) => tag.name),
      totalCents: givingByContact.get(contact.id)?._sum.amountCents ?? 0,
      lastGiftOn: givingByContact.get(contact.id)?._max.receivedOn ?? null,
    })),
  };
}

export async function getContact(id: string) {
  const contact = await db.contact.findUnique({
    where: { id },
    include: {
      tags: { select: { tag: true }, orderBy: { tag: { name: "asc" } } },
      donations: { orderBy: [{ receivedOn: "desc" }, { createdAt: "desc" }] },
      notes: {
        orderBy: { createdAt: "desc" },
        include: { author: { select: { name: true } } },
      },
    },
  });
  if (!contact) return null;

  return {
    ...contact,
    tags: contact.tags.map(({ tag }) => tag),
  };
}

export async function listTags() {
  return db.tag.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
}
