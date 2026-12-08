"use client";

import { useActionState } from "react";
import { Field, FormMessage, SubmitButton, type FormState } from "@/components/form";

export function TagPicker({
  action,
  tags,
  selectedIds,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  tags: { id: string; name: string }[];
  selectedIds: string[];
}) {
  const [state, formAction] = useActionState(action, {});

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <fieldset>
        <legend className="sr-only">Tags for this contact</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {tags.map((tag) => (
            <label key={tag.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="tagIds"
                value={tag.id}
                defaultChecked={selectedIds.includes(tag.id)}
                className="accent-evergreen size-4"
              />
              {tag.name}
            </label>
          ))}
        </div>
      </fieldset>
      <Field id="new-tag" name="newTag" label="New tag" error={state.errors?.newTag} />
      <FormMessage state={state} />
      <SubmitButton pendingText="Saving…">Save tags</SubmitButton>
    </form>
  );
}
