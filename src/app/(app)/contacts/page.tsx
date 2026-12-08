import type { Metadata } from "next";
import Link from "next/link";
import { LinkButton } from "@/components/link-button";
import { TagBadge } from "@/components/tag-badge";
import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { contactsUrl, parseContactFilters } from "@/lib/contacts/filters";
import { listContacts, listTags } from "@/lib/contacts/queries";
import { formatDay, fullName } from "@/lib/format";
import { formatCents } from "@/lib/money";

export const metadata: Metadata = { title: "Contacts" };

export default async function ContactsPage({ searchParams }: PageProps<"/contacts">) {
  const user = await requireUser();
  const filters = parseContactFilters(await searchParams);
  const [{ contacts, total, pageCount }, tags] = await Promise.all([
    listContacts(filters),
    listTags(),
  ]);

  return (
    <div className="max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl">Contacts</h1>
          <p className="text-ink-muted mt-1">
            {total} {total === 1 ? "person" : "people"}
            {filters.tag ? ` tagged ${filters.tag}` : ""}
            {filters.query ? ` matching “${filters.query}”` : ""}
          </p>
        </div>
        {can(user.role, "contacts:write") ? (
          <LinkButton href="/contacts/new">Add contact</LinkButton>
        ) : null}
      </div>

      <form
        role="search"
        aria-label="Filter contacts"
        className="mt-6 flex flex-wrap items-end gap-4"
        action="/contacts"
      >
        <div className="min-w-60 flex-1">
          <label htmlFor="q" className="block text-sm font-medium">
            Search
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={filters.query}
            placeholder="Name, email or organization"
            className="border-line bg-surface mt-1 block w-full rounded-md border px-3 py-2"
          />
        </div>
        <div>
          <label htmlFor="tag" className="block text-sm font-medium">
            Tag
          </label>
          <select
            id="tag"
            name="tag"
            defaultValue={filters.tag ?? ""}
            className="border-line bg-surface mt-1 block rounded-md border px-3 py-2"
          >
            <option value="">All tags</option>
            {tags.map((tag) => (
              <option key={tag.id} value={tag.name}>
                {tag.name}
              </option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-2 pb-2.5 text-sm">
          <input
            type="checkbox"
            name="archived"
            value="1"
            defaultChecked={filters.includeArchived}
            className="accent-evergreen size-4"
          />
          Include archived
        </label>
        <button
          type="submit"
          className="border-line bg-surface hover:bg-evergreen-soft rounded-md border px-4 py-2 font-medium"
        >
          Apply filters
        </button>
      </form>

      {contacts.length === 0 ? (
        <div className="border-line mt-8 rounded-md border border-dashed p-8 text-center">
          <p className="font-medium">No contacts match these filters.</p>
          <p className="text-ink-muted mt-1">
            Try a different search, or{" "}
            <Link href="/contacts" className="underline">
              clear the filters
            </Link>
            .
          </p>
        </div>
      ) : (
        <div className="border-line bg-surface mt-6 overflow-x-auto rounded-md border">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Contacts, sorted by last name</caption>
            <thead className="border-line bg-paper text-ink-muted border-b">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Name
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Organization
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  City
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Tags
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Last gift
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Total given
                </th>
              </tr>
            </thead>
            <tbody>
              {contacts.map((contact) => (
                <tr key={contact.id} className="border-line border-b last:border-0">
                  <th scope="row" className="px-4 py-3 font-medium">
                    <Link
                      href={`/contacts/${contact.id}`}
                      className="text-evergreen underline-offset-2 hover:underline"
                    >
                      {fullName(contact)}
                    </Link>
                    {contact.archivedAt ? (
                      <span className="text-ink-muted ml-2 text-xs">(archived)</span>
                    ) : null}
                  </th>
                  <td className="px-4 py-3">{contact.organization ?? "—"}</td>
                  <td className="px-4 py-3">{contact.city ?? "—"}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {contact.tags.map((tag) => (
                        <TagBadge key={tag} name={tag} />
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {contact.lastGiftOn ? formatDay(contact.lastGiftOn) : "No gifts yet"}
                  </td>
                  <td className="tabular px-4 py-3 text-right whitespace-nowrap">
                    {formatCents(contact.totalCents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pageCount > 1 ? (
        <nav aria-label="Pagination" className="mt-6 flex items-center gap-4">
          {filters.page > 1 ? (
            <Link href={contactsUrl({ ...filters, page: filters.page - 1 })} className="underline">
              Previous page
            </Link>
          ) : null}
          <p className="text-ink-muted text-sm">
            Page {filters.page} of {pageCount}
          </p>
          {filters.page < pageCount ? (
            <Link href={contactsUrl({ ...filters, page: filters.page + 1 })} className="underline">
              Next page
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
