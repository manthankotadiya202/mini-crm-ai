import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DonationForm } from "@/components/contacts/donation-form";
import { GivingTimeline } from "@/components/contacts/giving-timeline";
import { InsightPanel } from "@/components/contacts/insight-panel";
import { NoteForm } from "@/components/contacts/note-form";
import { TagPicker } from "@/components/contacts/tag-picker";
import { LinkButton } from "@/components/link-button";
import { TagBadge } from "@/components/tag-badge";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { getContact, listTags } from "@/lib/contacts/queries";
import { getSavedInsight } from "@/lib/insights/service";
import { DONATION_METHOD_LABELS, todayIsoDate } from "@/lib/contacts/schemas";
import { buildTimeline } from "@/lib/contacts/timeline";
import { formatDay, fullName } from "@/lib/format";
import { formatCents, sumCents } from "@/lib/money";
import { addDonation, addNote, setContactArchived, updateContactTags } from "../actions";

export const metadata: Metadata = { title: "Contact" };

const METHOD_OPTIONS = Object.entries(DONATION_METHOD_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export default async function ContactPage({ params }: PageProps<"/contacts/[id]">) {
  const { id } = await params;
  const [user, contact, allTags, insight] = await Promise.all([
    requireUser(),
    getContact(id),
    listTags(),
    getSavedInsight(id),
  ]);
  if (!contact) notFound();

  const isAdmin = can(user.role, "contacts:write");
  const totalCents = sumCents(contact.donations.map((donation) => donation.amountCents));
  const lastGift = contact.donations[0];
  const timeline = buildTimeline(
    contact.donations.map((donation) => ({
      id: donation.id,
      date: donation.receivedOn,
      amountCents: donation.amountCents,
      currency: donation.currency,
      method: donation.method,
      campaign: donation.campaign,
    })),
    contact.notes.map((note) => ({
      id: note.id,
      date: note.createdAt,
      body: note.body,
      authorName: note.author?.name ?? null,
    })),
  );

  return (
    <div className="max-w-6xl">
      <Link href="/contacts" className="text-sm underline">
        Back to contacts
      </Link>

      <header className="border-line mt-3 flex flex-wrap items-start justify-between gap-6 border-b pb-6">
        <div>
          <h1 className="text-4xl">{fullName(contact)}</h1>
          {contact.archivedAt ? (
            <p className="bg-danger-soft text-danger mt-2 inline-block rounded-md px-2 py-1 text-sm">
              Archived on {formatDay(contact.archivedAt)}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-1">
            {contact.tags.map((tag) => (
              <TagBadge key={tag.id} name={tag.name} />
            ))}
          </div>
        </div>
        <dl className="grid grid-cols-3 gap-6 text-right">
          <div>
            <dt className="text-ink-muted text-sm">Total given</dt>
            <dd className="tabular text-marigold font-serif text-3xl">{formatCents(totalCents)}</dd>
          </div>
          <div>
            <dt className="text-ink-muted text-sm">Gifts</dt>
            <dd className="tabular font-serif text-3xl">{contact.donations.length}</dd>
          </div>
          <div>
            <dt className="text-ink-muted text-sm">Last gift</dt>
            <dd className="pt-2 text-lg">
              {lastGift ? formatDay(lastGift.receivedOn) : "None yet"}
            </dd>
          </div>
        </dl>
      </header>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_20rem]">
        <section aria-labelledby="timeline-heading">
          <h2 id="timeline-heading" className="text-2xl">
            Giving and notes
          </h2>
          <div className="mt-4">
            <GivingTimeline items={timeline} />
          </div>
        </section>

        <aside className="space-y-8">
          <InsightPanel contactId={contact.id} insight={insight} />

          <section
            aria-labelledby="details-heading"
            className="border-line bg-surface rounded-md border p-5"
          >
            <h2 id="details-heading" className="text-xl">
              Details
            </h2>
            <dl className="mt-3 space-y-2 text-sm">
              {[
                ["Email", contact.email],
                ["Phone", contact.phone],
                ["Organization", contact.organization],
                ["City", contact.city],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-ink-muted">{label}</dt>
                  <dd className="break-words">{value ?? "Not recorded"}</dd>
                </div>
              ))}
            </dl>
            {isAdmin ? (
              <div className="mt-4 flex flex-wrap gap-2">
                <LinkButton href={`/contacts/${contact.id}/edit`} variant="secondary">
                  Edit details
                </LinkButton>
                <form action={setContactArchived.bind(null, contact.id, !contact.archivedAt)}>
                  <button
                    type="submit"
                    className="border-line bg-surface hover:bg-evergreen-soft rounded-md border px-4 py-2 font-medium"
                  >
                    {contact.archivedAt ? "Restore contact" : "Archive contact"}
                  </button>
                </form>
              </div>
            ) : null}
          </section>

          {isAdmin ? (
            <>
              <section
                aria-labelledby="donation-heading"
                className="border-line bg-surface rounded-md border p-5"
              >
                <h2 id="donation-heading" className="text-xl">
                  Record a donation
                </h2>
                <div className="mt-3">
                  <DonationForm
                    action={addDonation.bind(null, contact.id)}
                    methods={METHOD_OPTIONS}
                    today={todayIsoDate()}
                  />
                </div>
              </section>

              <section
                aria-labelledby="note-heading"
                className="border-line bg-surface rounded-md border p-5"
              >
                <h2 id="note-heading" className="text-xl">
                  Add a note
                </h2>
                <div className="mt-3">
                  <NoteForm action={addNote.bind(null, contact.id)} />
                </div>
              </section>

              <section
                aria-labelledby="tags-heading"
                className="border-line bg-surface rounded-md border p-5"
              >
                <h2 id="tags-heading" className="text-xl">
                  Tags
                </h2>
                <div className="mt-3">
                  <TagPicker
                    action={updateContactTags.bind(null, contact.id)}
                    tags={allTags}
                    selectedIds={contact.tags.map((tag) => tag.id)}
                  />
                </div>
              </section>
            </>
          ) : (
            <p className="text-ink-muted text-sm">
              You have read-only access. Ask an admin to record gifts or notes.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
