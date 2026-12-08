import { Suspense } from "react";
import { NavLink } from "@/components/nav-link";
import { requireUser } from "@/lib/auth/session";
import { logout } from "../login/actions";

async function CurrentUserPanel() {
  const user = await requireUser();
  return (
    <div className="border-t border-white/15 pt-4 text-sm text-white">
      <p className="font-medium">{user.name}</p>
      <p className="text-white/75">{user.role === "ADMIN" ? "Admin" : "Viewer (read only)"}</p>
      <form action={logout} className="mt-3">
        <button
          type="submit"
          className="rounded-md border border-white/30 px-3 py-1.5 text-white hover:bg-white/10"
        >
          Sign out
        </button>
      </form>
    </div>
  );
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <a
        href="#main"
        className="bg-surface text-ink sr-only z-50 rounded-md px-4 py-2 focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        Skip to main content
      </a>

      <aside className="bg-evergreen flex shrink-0 flex-col gap-6 px-4 py-5 md:w-60 md:py-8">
        <p className="px-3 font-serif text-xl text-white">Mini CRM</p>
        <nav aria-label="Main" className="flex-1">
          <ul className="flex gap-1 md:flex-col">
            <li>
              <NavLink href="/dashboard">Dashboard</NavLink>
            </li>
          </ul>
        </nav>
        <Suspense fallback={<div className="h-24" />}>
          <CurrentUserPanel />
        </Suspense>
      </aside>

      <main id="main" tabIndex={-1} className="flex-1 px-5 py-8 md:px-10">
        <Suspense fallback={<p className="text-ink-muted">Loading…</p>}>{children}</Suspense>
      </main>
    </div>
  );
}
