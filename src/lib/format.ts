const APP_TIME_ZONE = process.env.NEXT_PUBLIC_TIME_ZONE ?? "America/Toronto";

/** For DATE columns (e.g. receivedOn): stored at UTC midnight, so format in UTC to avoid an off-by-one day. */
export function formatDay(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/** For timestamps (e.g. note createdAt): shown in the organization's time zone. */
export function formatTimestamp(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: APP_TIME_ZONE,
  }).format(date);
}

export function fullName(contact: { firstName: string; lastName: string }): string {
  return `${contact.firstName} ${contact.lastName}`;
}
