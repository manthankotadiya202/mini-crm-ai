import "server-only";
import { db } from "@/lib/db";
import { fullName } from "@/lib/format";
import { fillMonths, percentChange, suggestFollowUps, type DonorStats } from "./metrics";

const DAY_MS = 24 * 60 * 60 * 1000;

export async function getDashboardData(now = new Date()) {
  const yearAgo = new Date(now.getTime() - 365 * DAY_MS);
  const twoYearsAgo = new Date(now.getTime() - 730 * DAY_MS);
  const firstMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));

  const [monthlyRows, current, previous, donorsLastYear, activeContacts, campaigns] =
    await Promise.all([
      // Grouping by month happens in Postgres, so this stays fast as donations grow.
      db.$queryRaw<{ month: Date; total: bigint; gifts: bigint }[]>`
      SELECT date_trunc('month', "receivedOn")::date AS month,
             SUM("amountCents") AS total,
             COUNT(*) AS gifts
      FROM "Donation"
      WHERE "receivedOn" >= ${firstMonth}
      GROUP BY 1
      ORDER BY 1`,
      db.donation.aggregate({
        where: { receivedOn: { gte: yearAgo } },
        _sum: { amountCents: true },
        _count: true,
      }),
      db.donation.aggregate({
        where: { receivedOn: { gte: twoYearsAgo, lt: yearAgo } },
        _sum: { amountCents: true },
      }),
      db.donation.groupBy({ by: ["contactId"], where: { receivedOn: { gte: yearAgo } } }),
      db.contact.count({ where: { archivedAt: null } }),
      db.donation.groupBy({
        by: ["campaign"],
        where: { receivedOn: { gte: yearAgo } },
        _sum: { amountCents: true },
        orderBy: { _sum: { amountCents: "desc" } },
      }),
    ]);

  const raisedCents = current._sum.amountCents ?? 0;
  const giftCount = current._count;

  return {
    raisedCents,
    raisedChange: percentChange(raisedCents, previous._sum.amountCents ?? 0),
    donorCount: donorsLastYear.length,
    averageGiftCents: giftCount === 0 ? 0 : Math.round(raisedCents / giftCount),
    activeContacts,
    months: fillMonths(
      monthlyRows.map((row) => ({
        month: row.month,
        totalCents: Number(row.total),
        giftCount: Number(row.gifts),
      })),
      now,
    ),
    campaigns: campaigns.map((row) => ({
      label: row.campaign ?? "No campaign",
      totalCents: row._sum.amountCents ?? 0,
    })),
    followUps: suggestFollowUps(await getDonorStats(yearAgo), now),
  };
}

async function getDonorStats(yearAgo: Date): Promise<DonorStats[]> {
  const [contacts, allTime, lastYear, notes] = await Promise.all([
    db.contact.findMany({
      where: { archivedAt: null, donations: { some: {} } },
      select: { id: true, firstName: true, lastName: true },
    }),
    db.donation.groupBy({
      by: ["contactId"],
      _count: true,
      _min: { receivedOn: true },
      _max: { receivedOn: true },
    }),
    db.donation.groupBy({
      by: ["contactId"],
      where: { receivedOn: { gte: yearAgo } },
      _sum: { amountCents: true },
    }),
    db.note.groupBy({ by: ["contactId"], _max: { createdAt: true } }),
  ]);

  const allTimeById = new Map(allTime.map((row) => [row.contactId, row]));
  const lastYearById = new Map(lastYear.map((row) => [row.contactId, row._sum.amountCents ?? 0]));
  const lastNoteById = new Map(notes.map((row) => [row.contactId, row._max.createdAt]));

  return contacts.map((contact) => {
    const stats = allTimeById.get(contact.id);
    return {
      contactId: contact.id,
      name: fullName(contact),
      giftCount: stats?._count ?? 0,
      firstGiftOn: stats?._min.receivedOn ?? null,
      lastGiftOn: stats?._max.receivedOn ?? null,
      last12MonthsCents: lastYearById.get(contact.id) ?? 0,
      lastNoteAt: lastNoteById.get(contact.id) ?? null,
    };
  });
}
