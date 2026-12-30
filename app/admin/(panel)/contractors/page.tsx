import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { submitCompany } from "@/app/admin/contractor-actions";
import { FormDialog } from "@/components/admin/FormDialog";
import { PageHeader } from "@/components/admin/PageHeader";
import { requireAdmin } from "@/lib/auth";
import { formatPhone } from "@/lib/contact";
import { companyFields, isStage, placeName, stages, type Stage } from "@/lib/contractor";
import { listCompanies } from "@/lib/contractors";
import { formatDate, today } from "@/lib/format";

export const metadata: Metadata = { title: "Contractors" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const cell = "py-3 pr-6 align-top";

export default async function Contractors({ searchParams }: Props) {
  await requireAdmin();
  const params = await searchParams;
  const search = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const stage = isStage(params.stage) ? params.stage : null;
  const { companies, counts } = await listCompanies(getCloudflareContext().env.DB, search, stage);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const now = today();
  const href = (to: Stage | null) => {
    const query = new URLSearchParams({ ...(search && { q: search }), ...(to && { stage: to }) }).toString();
    return `/admin/contractors${query && `?${query}`}`;
  };

  return (
    <>
      <PageHeader title={<>Contractors <span className="font-normal text-muted tabular-nums">{total}</span></>}>
        <FormDialog open="Add contractor" title="Add contractor" save={submitCompany.bind(null, null)} fields={companyFields()} submit="Add Contractor" look="primary" />
      </PageHeader>
      <div className="px-4 pt-4 pb-20 sm:px-6">
        <div className="flex flex-wrap items-center gap-3 text-[0.8125rem]">
          <Form action="/admin/contractors" role="search" className="flex w-full gap-2 sm:w-auto">
            <input key={search} type="search" name="q" defaultValue={search} aria-label="Search contractors" placeholder="Company, person, city" className="min-h-9 w-full min-w-0 appearance-none rounded-none border border-[#767676] bg-white px-2.5 text-base placeholder:text-muted hover:border-black sm:w-56 sm:text-[0.8125rem]" />
            {stage && <input type="hidden" name="stage" value={stage} />}
            <button type="submit" className="min-h-9 cursor-pointer border border-black px-3.5 font-medium transition-colors hover:bg-black hover:text-white">Search</button>
          </Form>
          <nav aria-label="Stage" className="flex flex-wrap font-medium">
            {[null, ...(Object.keys(stages) as Stage[])].map((s) => (
              <Link key={s ?? "all"} href={href(s)} prefetch={false} aria-current={s === stage ? "page" : undefined} className="-ml-px inline-flex min-h-9 items-center gap-1.5 border border-black px-3 first:ml-0 hover:bg-paper aria-[current]:bg-black aria-[current]:text-white">
                {s ? stages[s] : "All"} <span className="font-normal tabular-nums">{s ? (counts[s] ?? 0) : total}</span>
              </Link>
            ))}
          </nav>
        </div>

        {companies.length ? (
          <table className="mt-4 w-full text-left text-sm max-md:block">
            <thead className="max-md:sr-only">
              <tr className="border-b border-black text-[0.8125rem]">
                {["Company", "Contact", "Stage", "Looking for", "Follow up"].map((h) => <th key={h} scope="col" className="py-2 pr-6 font-medium">{h}</th>)}
              </tr>
            </thead>
            <tbody className="max-md:block">
              {companies.map((c) => (
                <tr key={c.id} className="border-b border-line max-md:grid max-md:gap-1 max-md:py-3 max-md:[&>td]:p-0">
                  <td className={cell}>
                    <Link href={`/admin/contractors/${c.id}`} prefetch={false} className="font-medium wrap-anywhere underline-offset-4 hover:underline">{c.name}</Link>
                    <p className="text-muted">{[c.work, placeName(c)].filter(Boolean).join(" · ")}</p>
                  </td>
                  <td className={cell}>
                    {c.contact && <p>{c.contact}</p>}
                    {c.phone && <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} className="whitespace-nowrap underline underline-offset-4">{formatPhone(c.phone)}</a>}
                  </td>
                  <td className={cell}>{stages[c.stage]}</td>
                  <td className={cell}>{c.openNeeds ? `${c.people} ${c.people === 1 ? "person" : "people"}` : <span className="text-muted">Nothing open</span>}</td>
                  <td className={cell}>{c.followUp ? <span className={c.followUp <= now ? "font-semibold" : ""}>{c.followUp < now ? "Overdue: " : c.followUp === now ? "Today: " : ""}{formatDate(c.followUp)}</span> : <span className="text-muted max-md:hidden">None</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="max-w-xl py-12 leading-relaxed text-muted">{search || stage ? "No contractors match." : "No contractors yet. Add the first company, then add what they need to see which candidates fit."}</p>
        )}
      </div>
    </>
  );
}
