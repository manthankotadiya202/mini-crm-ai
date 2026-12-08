"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton, type FormState } from "@/components/form";

export function InsightButton({
  action,
  hasInsight,
}: {
  action: (state: FormState) => Promise<FormState>;
  hasInsight: boolean;
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className="mt-4 space-y-2">
      <SubmitButton pendingText="Writing summary…">
        {hasInsight ? "Refresh summary" : "Generate summary"}
      </SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
