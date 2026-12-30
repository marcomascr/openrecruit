import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Metadata } from "next";
import Link from "next/link";
import { AccountMenu } from "@/components/admin/AccountMenu";
import { AdminNav } from "@/components/admin/AdminNav";
import { LiveUpdates } from "@/components/admin/LiveUpdates";
import { getUpdates } from "@/lib/applicants";
import { requireAdmin } from "@/lib/auth";
import { listPasskeys } from "@/lib/passkeys";
import { getSite } from "@/lib/site-page";

export async function generateMetadata(): Promise<Metadata> {
  const { name } = await getSite();
  return { title: { default: "Candidates", template: `%s | ${name.replaceAll("%", "")} Admin` }, robots: { index: false, follow: false } };
}

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const [site, { latest, version }, passkeys] = await Promise.all([getSite(), getUpdates(getCloudflareContext().env.DB, null), listPasskeys(admin)]);
  return (
    <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] print:block">
      {/* A bar across the top on phones, and a panel down the side on computers. */}
      <header className="sticky top-0 z-20 flex min-h-14 items-center justify-between gap-4 border-b border-line bg-paper px-4 sm:px-6 lg:h-dvh lg:flex-col lg:items-stretch lg:justify-start lg:gap-0 lg:border-r lg:border-b-0 lg:px-0 print:hidden">
        <Link href="/admin" className="flex shrink-0 items-center gap-1.5 py-2 text-[0.9375rem] font-semibold tracking-[-0.02em] lg:h-14 lg:px-5">
          {site.name} <span className="hidden font-normal text-muted sm:inline">Admin</span>
        </Link>
        <AdminNav />
        <div className="flex min-w-0 items-center gap-4 text-[0.8125rem] sm:gap-5 lg:mt-auto lg:h-14 lg:justify-between lg:gap-2 lg:border-t lg:border-line lg:pr-3 lg:pl-2">
          <div className="shrink-0 lg:order-last"><LiveUpdates latest={latest} version={version} /></div>
          <AccountMenu email={admin} passkeys={passkeys} />
        </div>
      </header>
      <main id="main" tabIndex={-1} className="min-w-0 outline-none">{children}</main>
    </div>
  );
}
