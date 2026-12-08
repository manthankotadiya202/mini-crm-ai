"use server";

import { refresh } from "next/cache";
import type { FormState } from "@/components/form";
import { ForbiddenError, requirePermission } from "@/lib/auth/session";
import { generateInsight } from "@/lib/insights/service";
import { createRateLimiter } from "@/lib/rate-limit";

// Each user can generate 10 summaries every 10 minutes, to keep model costs predictable.
const insightLimiter = createRateLimiter({ limit: 10, windowMs: 10 * 60 * 1000 });

export async function generateSummary(contactId: string, _prev: FormState): Promise<FormState> {
  let userId: string;
  try {
    userId = (await requirePermission("insights:generate")).id;
  } catch (error) {
    if (error instanceof ForbiddenError) return { message: "You don't have access to summaries." };
    throw error;
  }

  const limit = insightLimiter.check(userId);
  if (!limit.allowed) {
    const minutes = Math.ceil(limit.retryAfterMs / 60_000);
    return { message: `You've generated a lot of summaries. Try again in ${minutes} min.` };
  }

  const result = await generateInsight(contactId);
  if (!result) return { message: "This contact no longer exists." };

  refresh();
  return {
    ok: true,
    message: result.reused ? "Nothing has changed since the last summary." : "Summary updated.",
  };
}
