"use client";

import { useActionState } from "react";
import { Field, FormMessage, SubmitButton, type FormState } from "@/components/form";

type ContactValues = {
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  organization: string | null;
  city: string | null;
};

export function ContactForm({
  action,
  initial,
  submitLabel,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  initial?: ContactValues;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, {});
  const value = (name: keyof ContactValues) => state.values?.[name] ?? initial?.[name] ?? "";

  return (
    <form action={formAction} className="max-w-xl space-y-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          name="firstName"
          label="First name"
          required
          autoComplete="off"
          defaultValue={value("firstName")}
          error={state.errors?.firstName}
        />
        <Field
          name="lastName"
          label="Last name"
          required
          autoComplete="off"
          defaultValue={value("lastName")}
          error={state.errors?.lastName}
        />
      </div>
      <Field
        name="email"
        label="Email"
        type="email"
        defaultValue={value("email")}
        error={state.errors?.email}
      />
      <Field
        name="phone"
        label="Phone"
        type="tel"
        defaultValue={value("phone")}
        error={state.errors?.phone}
      />
      <Field
        name="organization"
        label="Organization"
        defaultValue={value("organization")}
        error={state.errors?.organization}
      />
      <Field name="city" label="City" defaultValue={value("city")} error={state.errors?.city} />
      <FormMessage state={state} />
      <SubmitButton pendingText="Saving…">{submitLabel}</SubmitButton>
    </form>
  );
}
