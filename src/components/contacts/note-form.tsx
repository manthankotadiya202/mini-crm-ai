"use client";

import { useActionState } from "react";
import { FieldError, FormMessage, SubmitButton, type FormState } from "@/components/form";

export function NoteForm({
  action,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
}) {
  const [state, formAction] = useActionState(action, {});
  const error = state.errors?.body;

  return (
    <form action={formAction} className="space-y-3" noValidate>
      <label htmlFor="note-body" className="block text-sm font-medium">
        Note
      </label>
      <textarea
        id="note-body"
        name="body"
        rows={4}
        required
        maxLength={2000}
        defaultValue={state.ok ? "" : (state.values?.body ?? "")}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "note-body-error" : undefined}
        className="border-line bg-surface aria-[invalid=true]:border-danger block w-full rounded-md border px-3 py-2"
      />
      <FieldError id="note-body-error" message={error} />
      <FormMessage state={state} />
      <SubmitButton pendingText="Adding…">Add note</SubmitButton>
    </form>
  );
}
