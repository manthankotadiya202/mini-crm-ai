"use client";

import { useActionState } from "react";
import { Field, FormMessage, SelectField, SubmitButton, type FormState } from "@/components/form";

export function DonationForm({
  action,
  methods,
  today,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  methods: { value: string; label: string }[];
  today: string;
}) {
  const [state, formAction] = useActionState(action, {});
  const values = state.ok ? {} : (state.values ?? {});

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <Field
        id="donation-amount"
        name="amount"
        label="Amount (CAD)"
        required
        inputMode="decimal"
        hint="For example 50 or 125.50"
        defaultValue={values.amount ?? ""}
        error={state.errors?.amount}
      />
      <Field
        id="donation-date"
        name="receivedOn"
        label="Date received"
        type="date"
        required
        max={today}
        defaultValue={values.receivedOn ?? today}
        error={state.errors?.receivedOn}
      />
      <SelectField
        name="method"
        label="Method"
        options={methods}
        defaultValue={values.method ?? "CARD"}
        error={state.errors?.method}
      />
      <Field
        id="donation-campaign"
        name="campaign"
        label="Campaign"
        defaultValue={values.campaign ?? ""}
        error={state.errors?.campaign}
      />
      <FormMessage state={state} />
      <SubmitButton pendingText="Recording…">Record donation</SubmitButton>
    </form>
  );
}
