/**
 * Deterministic demo data. Uses a seeded random generator so every run
 * produces the same contacts, which keeps screenshots and tests stable.
 * All names and addresses are fictional.
 */

export function createRandom(seed: number) {
  let state = seed >>> 0;
  const next = () => {
    // mulberry32
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (min: number, max: number) => Math.floor(next() * (max - min + 1)) + min,
    pick: <T>(items: readonly T[]): T => items[Math.floor(next() * items.length)],
  };
}

export const FIRST_NAMES = [
  "Amara",
  "Ben",
  "Chloé",
  "Dev",
  "Elena",
  "Farah",
  "Gabriel",
  "Hana",
  "Isaac",
  "Jasmine",
  "Kofi",
  "Leah",
  "Mateo",
  "Nadia",
  "Owen",
  "Priya",
  "Quinn",
  "Rosa",
  "Samir",
  "Tess",
  "Uma",
  "Victor",
  "Wen",
  "Yusuf",
  "Zoe",
  "Arjun",
  "Bianca",
  "Caleb",
  "Dina",
  "Emeka",
] as const;

export const LAST_NAMES = [
  "Okafor",
  "Tremblay",
  "Singh",
  "Nguyen",
  "Martin",
  "Haddad",
  "Roy",
  "Chen",
  "Gagnon",
  "Patel",
  "Mensah",
  "Lévesque",
  "Kim",
  "Fraser",
  "Ali",
  "Côté",
  "Sato",
  "Morin",
  "Reyes",
  "Bouchard",
] as const;

export const CITIES = [
  "Toronto",
  "Ottawa",
  "Montréal",
  "Hamilton",
  "Waterloo",
  "Kingston",
] as const;

export const ORGANIZATIONS = [
  null,
  null,
  null,
  "Northfield Library",
  "Harbour Credit Union",
  "Maple Row Bakery",
  "Lakeside Clinic",
  "Brightpath Tutoring",
] as const;

export const TAGS = [
  "Monthly donor",
  "Volunteer",
  "Board",
  "Gala 2026",
  "Major donor",
  "Newsletter",
] as const;

export const CAMPAIGNS = [
  null,
  "Spring appeal",
  "Year-end appeal",
  "Gala 2026",
  "Food bank drive",
] as const;

export const NOTE_TEMPLATES = [
  "Called to thank them for their gift. Interested in volunteering at the next food bank drive.",
  "Met at the gala. Asked for a tax receipt by email.",
  "Prefers to be contacted by email, not phone.",
  "Mentioned their employer matches donations. Follow up with matching form.",
  "Moved to a new address. Updated city.",
  "Asked about joining the board next year.",
  "Sent a handwritten thank-you card.",
] as const;
