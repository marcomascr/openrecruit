import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { addCompanyNote, removeCompany, submitCompany, submitNeed } from "@/app/admin/contractor-actions";
import { ActionButton } from "@/components/admin/ActionButton";
import { FormDialog } from "@/components/admin/FormDialog";
import { NoteForm } from "@/components/admin/NoteForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { requireAdmin } from "@/lib/auth";
import { formatPhone } from "@/lib/contact";
import { companyFields, needFields, placeName, stages } from "@/lib/contractor";
import { getCompany, matchesFor, openCandidates } from "@/lib/contractors";
import { formatDate, formatMoment, today } from "@/lib/format";

export const metadata: Metadata = { title: "Contractor" };

const heading = "text-lg font-semibold tracking-[-0.02em]";
const link = "underline underline-offset-4";

export default async function ContractorPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = Number((await params).id);
  const { DB } = getCloudflareContext().env;
  const found = Number.isSafeInteger(id) ? await getCompany(DB, id) : null;
  if (!found) notFound();
  const { company: c, needs, notes } = found;
  const people = needs.some((n) => !n.closedAt) ? await openCandidates(DB) : [];
  const now = today();
  const details: [string, React.ReactNode][] = [
    ["Stage", stages[c.stage]],
    ["Contact", c.contact],
    ["Phone", c.phone && <a key="p" href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} className={link}>{formatPhone(c.phone)}</a>],
    ["Email", c.email && <a key="e" href={`mailto:${encodeURIComponent(c.email)}`} className={link}>{c.email}</a>],
    ["Location", c.state && `${placeName(c)} ${c.zip}`],
    ["Type of work", c.work],
    ["Follow up", c.followUp && <span key="f" className={c.followUp <= now ? "font-semibold" : ""}>{formatDate(c.followUp)}{c.followUp < now ? ", overdue" : c.followUp === now ? ", today" : ""}</span>],
  ];

  return (
    <>
      <PageHeader title={c.name}>
        <div className="flex items-center gap-4">
          <Link href="/admin/contractors" className="py-2 text-[0.8125rem] underline underline-offset-4">All contractors</Link>
          <FormDialog open="Add a need" title={`What ${c.name} needs`} save={submitNeed.bind(null, c.id, null)} fields={needFields(undefined, c)} submit="Save and See Matches" look="primary" />
        </div>
      </PageHeader>
      <div className="grid max-w-[80rem] gap-x-14 gap-y-10 px-4 pt-5 pb-20 sm:px-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <section aria-labelledby="needs-title">
            <h2 id="needs-title" className={heading}>Looking for</h2>
            {needs.length ? (
              <ul className="mt-3 border-t border-line">
                {needs.map((n) => {
                  const fits = n.closedAt ? 0 : matchesFor(n, people).filter((p) => p.group === "fits").length;
                  return (
                    <li key={n.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-line py-3">
                      <div className="min-w-0">
                        <Link href={`/admin/contractors/${c.id}/needs/${n.id}`} prefetch={false} className="font-medium wrap-anywhere underline underline-offset-4">{n.title}</Link>
                        <p className="text-sm text-muted">{[`${n.openings} ${n.openings === 1 ? "person" : "people"}`, placeName(n), n.pay, n.starts && `Starts ${formatDate(n.starts)}`].filter(Boolean).join(" · ")}</p>
                      </div>
                      <p className="text-sm">{n.closedAt ? <span className="text-muted">Closed</span> : `${fits} ${fits === 1 ? "candidate fits" : "candidates fit"}`}</p>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 max-w-xl leading-relaxed text-muted">Nothing yet. Add a need, such as two helpers in Dallas, to see which candidates fit.</p>
            )}
          </section>

          <section aria-labelledby="notes-title" className="mt-10">
            <h2 id="notes-title" className={`${heading} mb-3`}>Notes</h2>
            <NoteForm action={addCompanyNote.bind(null, c.id)} />
            {notes.length > 0 && (
              <ul className="mt-6 border-t border-line">
                {notes.map((n) => (
                  <li key={n.id} className="border-b border-line py-3">
                    <p className="leading-relaxed wrap-anywhere whitespace-pre-line">{n.body}</p>
                    <p className="mt-1 text-sm text-muted">{n.admin}, {formatMoment(n.createdAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section aria-labelledby="details-title" className="min-w-0">
          <div className="flex items-center justify-between gap-4">
            <h2 id="details-title" className={heading}>Details</h2>
            <FormDialog open="Edit details" title="Edit details" save={submitCompany.bind(null, c.id)} fields={companyFields(c)} submit="Save Changes" look="link" />
          </div>
          <dl className="mt-1 border-t border-line text-sm">
            {details.filter(([, value]) => value).map(([label, value]) => (
              <div key={label} className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3 border-b border-line py-2.5">
                <dt className="text-muted">{label}</dt>
                <dd className="wrap-anywhere">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-8">
            <ActionButton action={removeCompany.bind(null, c.id)} label="Delete contractor" busy="Deleting…" confirm={`Delete ${c.name}, with its needs, notes, and record of who you sent? This can’t be undone.`} />
          </div>
        </section>
      </div>
    </>
  );
}
