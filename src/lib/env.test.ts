import { describe, expect, it } from "vitest";
import { requireEnv } from "./env";

describe("requireEnv", () => {
  it("returns the value when it is set", () => {
    expect(requireEnv("DATABASE_URL", { DATABASE_URL: "postgres://x" })).toBe("postgres://x");
  });

  it("throws a readable error when the value is missing or blank", () => {
    expect(() => requireEnv("DATABASE_URL", {})).toThrow(
      "Missing required environment variable: DATABASE_URL",
    );
    expect(() => requireEnv("DATABASE_URL", { DATABASE_URL: "  " })).toThrow();
  });
});
