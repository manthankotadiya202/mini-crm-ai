/**
 * Reads a required environment variable and fails fast with a clear message.
 * Keeps configuration errors out of runtime code paths.
 */
export function requireEnv(
  name: string,
  env: Record<string, string | undefined> = process.env,
): string {
  const value = env[name];
  if (value === undefined || value.trim() === "") {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}
