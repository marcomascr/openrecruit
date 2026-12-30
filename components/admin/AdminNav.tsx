"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/admin", label: "Candidates", icon: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9c0-4 3-6 7-6s7 2 7 6M16 3.5a4 4 0 0 1 0 7M18.5 14.5c2.2.8 3.5 2.6 3.5 5.5" },
  { href: "/admin/contractors", label: "Contractors", icon: "M3 21h18M5 21V4h9v17M14 9h5v12M8.5 8h2M8.5 12h2M8.5 16h2" },
];

export function AdminNav() {
  const path = usePathname();
  const isHere = (href: string) => path.startsWith("/admin/contractors") === (href === "/admin/contractors");
  return (
    <nav aria-label="Admin" className="flex gap-4 text-[0.8125rem] sm:gap-5 lg:grid lg:gap-0.5 lg:px-2">
      {items.map(({ href, label, icon }) => (
        <Link
          key={href}
          href={href}
          prefetch={false}
          aria-current={isHere(href) ? "page" : undefined}
          className="flex min-h-11 items-center gap-2.5 underline-offset-4 aria-[current]:font-medium max-lg:hover:underline lg:min-h-9 lg:px-3 lg:hover:bg-line lg:aria-[current]:bg-line"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="hidden size-4.5 shrink-0 lg:block"><path d={icon} /></svg>
          {label}
        </Link>
      ))}
    </nav>
  );
}
