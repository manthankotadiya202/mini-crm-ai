import Link from "next/link";

export default function ContactNotFound() {
  return (
    <div className="max-w-xl">
      <h1 className="text-3xl">Contact not found</h1>
      <p className="text-ink-muted mt-2">It may have been removed, or the link is wrong.</p>
      <Link href="/contacts" className="mt-4 inline-block underline">
        Go to contacts
      </Link>
    </div>
  );
}
