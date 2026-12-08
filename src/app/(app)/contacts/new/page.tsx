import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/contacts/contact-form";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { createContact } from "../actions";

export const metadata: Metadata = { title: "Add contact" };

export default async function NewContactPage() {
  const user = await requireUser();

  return (
    <div className="max-w-3xl">
      <Link href="/contacts" className="text-sm underline">
        Back to contacts
      </Link>
      <h1 className="mt-3 text-3xl">Add contact</h1>
      {can(user.role, "contacts:write") ? (
        <div className="mt-6">
          <ContactForm action={createContact} submitLabel="Add contact" />
        </div>
      ) : (
        <p className="text-ink-muted mt-4">
          Only admins can add contacts. Ask an admin if someone is missing.
        </p>
      )}
    </div>
  );
}
