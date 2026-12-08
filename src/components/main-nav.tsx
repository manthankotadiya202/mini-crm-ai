import Link from "next/link";
import { Suspense } from "react";
import { NavLink } from "./nav-link";

const ITEMS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/contacts", label: "Contacts" },
];

function NavList({ active }: { active: boolean }) {
  return (
    <ul className="flex gap-1 md:flex-col">
      {ITEMS.map((item) => (
        <li key={item.href}>
          {active ? (
            <NavLink href={item.href}>{item.label}</NavLink>
          ) : (
            <Link href={item.href} className="block rounded-md px-3 py-2 text-[15px] text-white/80">
              {item.label}
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}

/**
 * The active-page highlight needs the current URL, which is only known at request time.
 * The fallback renders the same links without the highlight so the static shell is usable.
 */
export function MainNav() {
  return (
    <nav aria-label="Main" className="flex-1">
      <Suspense fallback={<NavList active={false} />}>
        <NavList active />
      </Suspense>
    </nav>
  );
}
