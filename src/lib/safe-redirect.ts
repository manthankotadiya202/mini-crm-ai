/**
 * Only allows redirects to paths inside this app.
 * Blocks open redirects like `//evil.com`, `https://evil.com` or `/\evil.com`.
 */
export function safeRedirectPath(value: unknown, fallback = "/dashboard"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (/[\r\n]/.test(value)) return fallback;
  return value;
}
