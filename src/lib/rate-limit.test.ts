import { describe, expect, it } from "vitest";
import { createRateLimiter } from "./rate-limit";

describe("createRateLimiter", () => {
  it("allows requests up to the limit, then blocks until the window resets", () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: 1000 });
    expect(limiter.check("k", 0).allowed).toBe(true);
    expect(limiter.check("k", 10).allowed).toBe(true);
    expect(limiter.check("k", 20)).toEqual({ allowed: false, retryAfterMs: 980 });
    expect(limiter.check("k", 1000).allowed).toBe(true);
  });

  it("tracks keys separately and can be reset", () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000 });
    limiter.check("a", 0);
    expect(limiter.check("b", 0).allowed).toBe(true);
    expect(limiter.check("a", 0).allowed).toBe(false);
    limiter.reset("a");
    expect(limiter.check("a", 0).allowed).toBe(true);
  });
});
