"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/learn", label: "Learn" },
  { href: "/account", label: "Account" },
  { href: "/sort", label: "Sorting" },
  { href: "/compare", label: "Compare" },
  { href: "/search", label: "Searching" },
  { href: "/algorithms", label: "Algorithm guide" },
] as const;

export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex flex-wrap items-center gap-1">
      {LINKS.map(({ href, label }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`rounded-md px-3 py-2 text-sm font-medium ${
              active ? "bg-accent text-accent-fg" : "text-fg hover:bg-surface-2"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
