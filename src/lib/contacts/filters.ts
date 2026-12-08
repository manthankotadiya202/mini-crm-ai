import { z } from "zod";

const filterSchema = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
  tag: z.string().trim().max(40).optional().catch(undefined),
  archived: z.literal("1").optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10_000).optional().catch(undefined),
});

/** Parses list filters from the URL. Bad values fall back to defaults instead of erroring. */
export function parseContactFilters(searchParams: Record<string, string | string[] | undefined>) {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const parsed = filterSchema.parse({
    q: first(searchParams.q),
    tag: first(searchParams.tag),
    archived: first(searchParams.archived),
    page: first(searchParams.page),
  });
  return {
    query: parsed.q || undefined,
    tag: parsed.tag || undefined,
    includeArchived: parsed.archived === "1",
    page: parsed.page ?? 1,
  };
}

/** Builds a contacts list URL, keeping current filters and dropping empty ones. */
export function contactsUrl(filters: {
  query?: string;
  tag?: string;
  includeArchived?: boolean;
  page?: number;
}) {
  const params = new URLSearchParams();
  if (filters.query) params.set("q", filters.query);
  if (filters.tag) params.set("tag", filters.tag);
  if (filters.includeArchived) params.set("archived", "1");
  if (filters.page && filters.page > 1) params.set("page", String(filters.page));
  const query = params.toString();
  return query ? `/contacts?${query}` : "/contacts";
}
