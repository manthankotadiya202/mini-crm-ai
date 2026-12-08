import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContactForm } from "@/components/contacts/contact-form";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { getContact } from "@/lib/contacts/queries";
import { fullName } from "@/lib/format";
import { updateContact } from "../../actions";

export const metadata: Metadata = { title: "Edit contact" };

export default async function EditContactPage({ params }: PageProps<"/contacts/[id]/edit">) {
  const { id } = await params;
  const [user, contact] = await Promise.all([requireUser(), getContact(id)]);
  if (!contact) notFound();

  return (
    <div className="max-w-3xl">
      <Link href={`/contacts/${contact.id}`} className="text-sm underline">
        Back to {fullName(contact)}
      </Link>
      <h1 className="mt-3 text-3xl">Edit {fullName(contact)}</h1>
      {can(user.role, "contacts:write") ? (
        <div className="mt-6">
          <ContactForm
            action={updateContact.bind(null, contact.id)}
            initial={contact}
            submitLabel="Save changes"
          />
        </div>
      ) : (
        <p className="text-ink-muted mt-4">Only admins can edit contacts.</p>
      )}
    </div>
  );
}
