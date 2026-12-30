import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { closeNeed, removeNeed, submitNeed } from "@/app/admin/contractor-actions";
import { ActionButton } from "@/components/admin/ActionButton";
import { FormDialog } from "@/components/admin/FormDialog";
import { PageHeader } from "@/components/admin/PageHeader";
import { statuses } from "@/lib/application";
import { requireAdmin } from "@/lib/auth";
import { formatPhone } from "@/lib/contact";
import { licenseNeeds, needFields, placeName } from "@/lib/contractor";
import { getCompany, matchesFor, openCandidates } from "@/lib/contractors";
import { formatDate, formatYears } from "@/lib/format";
import { groups } from "@/lib/matching";

export const metadata: Metadata = { title: "Matches" };

export default async function NeedPage({ params }: { params: Promise<{ id: string; need: string }> }) {
  await requireAdmin();
  const { id, need } = await params;
  const { DB } = getCloudflareContext().env;
  const found = Number.isSafeInteger(Number(id)) ? await getCompany(DB, Number(id)) : null;
  const n = found?.needs.find((x) => x.id === Number(need));
  if (!found || !n) notFound();
  const everyone = await openCandidates(DB);
  const matches = matchesFor(n, everyone);
  const facts: [string, string | null][] = [
    ["People", String(n.openings)],
    ["Where", `${placeName(n)} ${n.zip}, within ${n.within} miles`],
    ["License", licenseNeeds[n.license]],
    ["Experience", n.years ? `At least ${formatYears(n.years)}` : "Not needed"],
    ["Skills", n.keywords.join(", ") || null],
    ["Pay", n.pay],
    ["Starts", n.starts && formatDate(n.starts)],
    ["Details", n.details],
  ];

  return (
    <>
      <PageHeader title={n.title}>
        <div className="flex items-center gap-4">
          <Link href={`/admin/contractors/${id}`} className="py-2 text-[0.8125rem] wrap-anywhere underline underline-offset-4">{found.company.name}</Link>
          <FormDialog open="Edit need" title="Edit need" save={submitNeed.bind(null, n.companyId, n.id)} fields={needFields(n)} submit="Save Changes" />
        </div>
      </PageHeader>
      <div className="grid max-w-[80rem] gap-x-14 gap-y-10 px-4 pt-5 pb-20 sm:px-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          {n.closedAt && <p className="mb-6 border border-black px-4 py-3 text-sm font-medium">This need is closed.</p>}
          {matches.length > 0 && <p className="mb-6 max-w-2xl leading-relaxed text-muted">Get each person’s OK before you share their details. Miles are in a straight line, so the drive is longer.</p>}
          {(Object.keys(groups) as (keyof typeof groups)[]).map((group) => {
            const people = matches.filter((m) => m.group === group);
            return people.length > 0 && (
              <section key={group} aria-labelledby={`${group}-title`} className="mb-10">
                <h2 id={`${group}-title`} className="text-lg font-semibold tracking-[-0.02em]">{groups[group].title} <span className="font-normal text-muted tabular-nums">{people.length}</span></h2>
                <p className="text-sm text-muted">{groups[group].hint}</p>
                <ul className="mt-3 border-t border-line">
                  {people.map((p) => (
                    <li key={p.id} className="grid gap-x-6 gap-y-1 border-b border-line py-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                      <div className="min-w-0">
                        <p><Link href={`/admin/applicants/${p.id}`} prefetch={false} className="font-medium wrap-anywhere underline underline-offset-4">{p.name}</Link> <span className="text-sm text-muted">{statuses[p.status]}</span></p>
                        <p className="text-sm">
                          {p.checks.map((c, i) => (
                            <span key={c.text}>{i > 0 && " · "}<span className={c.answer === "yes" ? "" : "font-semibold"}>{c.text}</span></span>
                          ))}
                        </p>
                        {n.keywords.length > 0 && <p className="text-sm text-muted">{p.matched.length ? `${p.matched.length} of ${n.keywords.length} skills: ${p.matched.join(", ")}` : "None of the skills listed"}</p>}
                      </div>
                      <a href={`tel:${p.phone.replace(/[^\d+]/g, "")}`} className="text-sm whitespace-nowrap underline underline-offset-4">{formatPhone(p.phone)}</a>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
          <p className="max-w-2xl leading-relaxed text-muted">
            {matches.length ? `${everyone.length - matches.length} of ${everyone.length} candidates aren’t shown, because they miss more than one thing.` : "No candidates come close. Try a longer distance, fewer years, or no license."}
          </p>
        </div>

        <section aria-labelledby="need-title" className="min-w-0">
          <h2 id="need-title" className="text-lg font-semibold tracking-[-0.02em]">What they need</h2>
          <dl className="mt-3 border-t border-line text-sm">
            {facts.filter(([, value]) => value).map(([label, value]) => (
              <div key={label} className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3 border-b border-line py-2.5">
                <dt className="text-muted">{label}</dt>
                <dd className="wrap-anywhere whitespace-pre-line">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 flex flex-wrap gap-3">
            <ActionButton action={closeNeed.bind(null, n.id, !n.closedAt)} label={n.closedAt ? "Open again" : "Mark as closed"} busy="Saving…" />
            <ActionButton action={removeNeed.bind(null, n.companyId, n.id)} label="Delete" busy="Deleting…" confirm="Delete this need? This can’t be undone." />
          </div>
        </section>
      </div>
    </>
  );
}
