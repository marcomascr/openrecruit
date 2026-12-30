import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/admin/PrintButton";
import { getApplicant } from "@/lib/applicants";
import { formatPlace } from "@/lib/application";
import { requireAdmin } from "@/lib/auth";
import { getCallRecord } from "@/lib/calls";
import { getSite } from "@/lib/site-page";

type Props = { params: Promise<{ id: string }> };

async function load({ params }: Props) {
  await requireAdmin();
  const id = Number((await params).id);
  const { DB } = getCloudflareContext().env;
  const person = Number.isSafeInteger(id) ? await getApplicant(DB, id) : null;
  if (!person) notFound();
  const { resume } = await getCallRecord(DB, person.current.email);
  if (!resume) notFound();
  return { applicant: person.current, resume };
}

/** The title becomes the suggested file name when saving as PDF. */
export async function generateMetadata(props: Props): Promise<Metadata> {
  return { title: { absolute: `${(await load(props)).applicant.name}, resume` } };
}

export default async function ResumePage(props: Props) {
  const [{ applicant, resume }, site] = await Promise.all([load(props), getSite()]);
  const lines = resume.body.split("\n");
  // The headline and job titles stand out. Everything after the Summary heading and before the next one is plain text.
  const inSummary = (i: number) => lines.slice(0, i).findLast((l) => l.startsWith("## "))?.trim() === "## Summary";
  return (
    <>
      <div className="flex flex-wrap items-center gap-4 border-b border-line bg-paper px-4 py-3 text-sm sm:px-6 print:hidden">
        <PrintButton />
        <p>{resume.approvedAt ? "To save a PDF, choose “Save as PDF” in the print window." : "This is a draft. Approve it before you send it to anyone."}</p>
      </div>
      <article className="mx-auto max-w-[46rem] px-6 py-12 print:max-w-none print:p-0">
        {!resume.approvedAt && <p className="mb-6 border border-black px-3 py-2 text-sm font-semibold">Draft, not approved</p>}
        <h1 className="text-4xl leading-none font-semibold tracking-[-0.04em] break-words uppercase">{applicant.name}</h1>
        <p className="mt-3">{formatPlace(applicant)}</p>
        <div className="mt-6 leading-relaxed break-words">
          {lines.map((line, i) => {
            if (!line.trim()) return null;
            if (line.startsWith("## ")) return <h2 key={i} className="mt-7 mb-2 break-after-avoid border-t border-black pt-3 text-lg font-semibold tracking-[-0.02em]">{line.slice(3)}</h2>;
            if (line.startsWith("- ")) return <p key={i} className="relative pl-5 before:absolute before:left-0 before:content-['•']">{line.slice(2)}</p>;
            return <p key={i} className={`mt-2 ${inSummary(i) ? "" : "font-medium"}`}>{line}</p>;
          })}
        </div>
        <p className="mt-10 border-t border-line pt-4 text-sm text-muted">Represented by {site.name}. To reach this candidate, write to {site.contractorEmail}.</p>
      </article>
    </>
  );
}
