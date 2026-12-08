"use client";

import { useFormStatus } from "react-dom";

export type FormState = {
  errors?: Record<string, string>;
  message?: string;
  ok?: boolean;
  /** Submitted values, sent back on error so React's automatic form reset doesn't wipe the user's input. */
  values?: Record<string, string>;
};

type FieldProps = {
  name: string;
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children?: React.ReactNode;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "name">;

const inputClass =
  "mt-1 block w-full rounded-md border border-line bg-surface px-3 py-2 aria-[invalid=true]:border-danger";

/** Text input with a visible label, optional hint and an error linked by aria-describedby. */
export function Field({ name, label, error, hint, required, id, ...inputProps }: FieldProps) {
  const inputId = id ?? `field-${name}`;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;

  return (
    <div>
      <label htmlFor={inputId} className="block text-sm font-medium">
        {label}
        {required ? null : <span className="text-ink-muted font-normal"> (optional)</span>}
      </label>
      {hint ? (
        <p id={hintId} className="text-ink-muted text-sm">
          {hint}
        </p>
      ) : null}
      <input
        id={inputId}
        name={name}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
        className={inputClass}
        {...inputProps}
      />
      <FieldError id={errorId} message={error} />
    </div>
  );
}

export function FieldError({ id, message }: { id?: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-danger mt-1 text-sm">
      {message}
    </p>
  );
}

export function SelectField({
  name,
  label,
  error,
  options,
  defaultValue,
}: {
  name: string;
  label: string;
  error?: string;
  options: { value: string; label: string }[];
  defaultValue?: string;
}) {
  const id = `field-${name}`;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <select
        id={id}
        name={name}
        defaultValue={defaultValue}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
        className={inputClass}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <FieldError id={errorId} message={error} />
    </div>
  );
}

export function SubmitButton({
  children,
  pendingText,
}: {
  children: React.ReactNode;
  pendingText: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="bg-evergreen hover:bg-evergreen/90 rounded-md px-4 py-2 font-medium text-white disabled:opacity-70"
    >
      {pending ? pendingText : children}
    </button>
  );
}

/** Announces the result of a form submission to screen readers. */
export function FormMessage({ state }: { state: FormState }) {
  return (
    <p
      role="status"
      aria-live="polite"
      className={`min-h-5 text-sm ${state.ok ? "text-evergreen" : "text-danger"}`}
    >
      {state.message}
    </p>
  );
}
