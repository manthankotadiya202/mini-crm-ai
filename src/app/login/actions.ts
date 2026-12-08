"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { createRateLimiter } from "@/lib/rate-limit";
import { safeRedirectPath } from "@/lib/safe-redirect";

export type LoginState = { error?: string; email?: string };

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
  next: z.string().optional(),
});

// 5 attempts per email + IP every 15 minutes.
const loginLimiter = createRateLimiter({ limit: 5, windowMs: 15 * 60 * 1000 });

// Used when the email doesn't exist, so both paths take about the same time.
const DUMMY_HASH =
  "scrypt$131072$8$1$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message, email: String(formData.get("email") ?? "") };
  }
  const { email, password, next } = parsed.data;

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const limit = loginLimiter.check(`${email}|${ip}`);
  if (!limit.allowed) {
    logger.warn("Login rate limited", { retryAfterMs: limit.retryAfterMs });
    return { error: "Too many sign-in attempts. Wait a few minutes and try again.", email };
  }

  const user = await db.user.findUnique({
    where: { email },
    select: { id: true, passwordHash: true },
  });
  const valid = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !valid) {
    logger.info("Failed sign-in attempt");
    // Same message for unknown email and wrong password, so accounts can't be discovered.
    return { error: "That email and password don't match an account.", email };
  }

  loginLimiter.reset(`${email}|${ip}`);
  await createSession(user.id);
  logger.info("User signed in", { userId: user.id });
  redirect(safeRedirectPath(next));
}

export async function logout(): Promise<void> {
  await destroySession();
  redirect("/login");
}
