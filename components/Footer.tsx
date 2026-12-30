import Link from "next/link";
import { orientationOpen } from "@/lib/flags";
import { links, type Site } from "@/lib/site";

const groups = [
  {
    label: "Company",
    items: [
      ["About", links.about],
      ...(orientationOpen ? [["Orientation", links.aboutOrientation]] : []),
      ["Candidates", links.candidates],
      ["Contractors", links.contractors],
      ["Contact", links.contact],
    ],
  },
  {
    label: "Legal",
    items: [
      ["Privacy Policy", "/privacy"],
      ["Terms of Service", "/terms"],
      ["Credits", "/photo-credits"],
    ],
  },
];

export function Footer({ site }: { site: Pick<Site, "name" | "slogan"> }) {
  return (
    <footer className="border-t border-line-dark bg-ink text-white">
      <div className="wrap grid gap-12 py-16 md:grid-cols-12">
        <div className="md:col-span-6">
          <Link href="/" className="text-2xl font-semibold tracking-[-0.03em]">{site.name}</Link>
          <p className="mt-3 max-w-xs text-muted-dark">{site.slogan}</p>
        </div>
        {groups.map((group) => (
          <nav key={group.label} aria-label={group.label} className="md:col-span-3">
            <ul>
              {group.items.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="inline-block py-1.5 text-sm underline-offset-4 hover:underline">{label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <p className="wrap pb-10 text-sm text-muted-dark">© {new Date().getFullYear()} {site.name}. All rights reserved.</p>
    </footer>
  );
}
