import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { DonationMethod, PrismaClient, Role } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/auth/password";
import {
  CAMPAIGNS,
  CITIES,
  FIRST_NAMES,
  LAST_NAMES,
  NOTE_TEMPLATES,
  ORGANIZATIONS,
  TAGS,
  createRandom,
} from "./seed-data";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
const random = createRandom(2026);

const CONTACT_COUNT = 48;
const DAY_MS = 24 * 60 * 60 * 1000;

function daysAgo(days: number): Date {
  const date = new Date(Date.now() - days * DAY_MS);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

/**
 * Demo users. Passwords come from the environment; the fallback is only allowed
 * outside production so a real deployment can't end up with a known password.
 */
function seedPassword(name: string): string {
  const value = process.env[name];
  if (value) return value;
  if (process.env.NODE_ENV === "production") {
    throw new Error(`${name} must be set when seeding a production database`);
  }
  return "demo-password";
}

async function seedUsers() {
  const users = [
    {
      email: "admin@example.com",
      name: "Alex Admin",
      role: Role.ADMIN,
      env: "SEED_ADMIN_PASSWORD",
    },
    {
      email: "viewer@example.com",
      name: "Val Viewer",
      role: Role.VIEWER,
      env: "SEED_VIEWER_PASSWORD",
    },
  ];
  for (const user of users) {
    const passwordHash = await hashPassword(seedPassword(user.env));
    await db.user.upsert({
      where: { email: user.email },
      update: { passwordHash, role: user.role },
      create: { email: user.email, name: user.name, role: user.role, passwordHash },
    });
  }
}

async function seedContacts() {
  const tags = await Promise.all(
    TAGS.map((name) => db.tag.upsert({ where: { name }, update: {}, create: { name } })),
  );

  for (let i = 0; i < CONTACT_COUNT; i++) {
    const firstName = FIRST_NAMES[i % FIRST_NAMES.length];
    const lastName = LAST_NAMES[(i * 7) % LAST_NAMES.length];
    const email = `${firstName}.${lastName}.${i}@example.org`
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase();

    const contactTags = tags.filter(() => random.next() < 0.25);
    const isMonthly = contactTags.some((tag) => tag.name === "Monthly donor");

    // Most contacts give a few times; some have lapsed (last gift over a year ago).
    const lapsed = random.next() < 0.2;
    const donationCount = isMonthly ? random.int(8, 14) : random.int(0, 5);
    const donations = Array.from({ length: donationCount }, (_, index) => {
      const dayOffset = isMonthly
        ? index * 30 + random.int(0, 5)
        : random.int(lapsed ? 380 : 5, lapsed ? 540 : 520);
      return {
        amountCents: isMonthly
          ? random.pick([2000, 2500, 5000])
          : random.pick([2500, 5000, 10000, 25000, 50000, 100000]),
        receivedOn: daysAgo(dayOffset),
        method: random.pick(Object.values(DonationMethod)),
        campaign: random.pick(CAMPAIGNS),
      };
    });

    const notes = Array.from({ length: random.int(0, 3) }, (_, index) => ({
      body: random.pick(NOTE_TEMPLATES),
      createdAt: daysAgo(random.int(1, 400) + index),
    }));

    await db.contact.upsert({
      where: { email },
      update: {},
      create: {
        firstName,
        lastName,
        email,
        phone:
          random.next() < 0.6 ? `+1-555-01${String(random.int(0, 99)).padStart(2, "0")}` : null,
        organization: random.pick(ORGANIZATIONS),
        city: random.pick(CITIES),
        tags: { create: contactTags.map((tag) => ({ tagId: tag.id })) },
        donations: { create: donations },
        notes: { create: notes },
      },
    });
  }
}

async function main() {
  await seedUsers();
  await seedContacts();
  const [contacts, donations] = await Promise.all([db.contact.count(), db.donation.count()]);
  console.log(`Seeded ${contacts} contacts and ${donations} donations.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
