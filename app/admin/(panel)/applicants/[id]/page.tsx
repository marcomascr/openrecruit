import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { checkLicense } from "@/app/admin/license-actions";
import { getCalls } from "@/app/admin/call-actions";
import { ActionButton } from "@/components/admin/ActionButton";
import { AvailabilityPanel } from "@/components/admin/AvailabilityPanel";
import { EditDetails } from "@/components/admin/EditDetails";
import { KeywordPanel } from "@/components/admin/KeywordPanel";
import { ScheduledCallRow, ScheduleForm } from "@/components/admin/NextCalls";
import { NoteForm } from "@/components/admin/NoteForm";
import { OrientationPanel } from "@/components/admin/OrientationPanel";
import { ResumeFile } from "@/components/admin/ResumeFile";
import { StatusSelect } from "@/components/admin/StatusSelect";
import { TheirTime } from "@/components/admin/TheirTime";
import { Timeline } from "@/components/admin/Timeline";
import { getApplicant, type Applicant } from "@/lib/applicants";
import { formatLanguages } from "@/lib/application";
import { requireAdmin } from "@/lib/auth";
import { getCallRecord } from "@/lib/calls";
import { formatPhone } from "@/lib/contact";
import { parseFilters, toQuery } from "@/lib/filters";
import { formatDay, formatYears } from "@/lib/format";
import { countKeywords, getKeywords } from "@/lib/keywords";
import { licensing, states } from "@/lib/licensing";
import { orientationOpen } from "@/lib/flags";
import { getOrientation } from "@/lib/orientation";
import { getFile } from "@/lib/resume-files";
import { latestCheck, licenseDigits } from "@/lib/tdlr";
import { timeZoneOf } from "@/lib/time-zone";
import { addNote, editApplicant, removeApplicant } from "../../../actions";

export const metadata: Metadata = { title: "Candidate" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ back?: string | string[] }> };

const heading = "text-lg font-semibold tracking-[-0.02em]";
const link = "underline underline-offset-4";

export default async function ApplicantPage({ params, searchParams }: Props) {
  await requireAdmin();
  const id = Number((await params).id);
  const { back } = await searchParams;
  const query = typeof back === "string" ? toQuery(parseFilters(new URLSearchParams(back))) : "";

  const { DB } = getCloudflareContext().env;
  const person = Number.isSafeInteger(id) ? await getApplicant(DB, id) : null;
  if (!person) notFound();
  const { current, earlier, activity } = person;
  // Links to an earlier application lead to the person's current one.
  if (current.id !== id) redirect(`/admin/applicants/${current.id}`);
  const [{ calls, resume, scheduled, sharedWith }, file, keywords, known, orientation] = await Promise.all([getCallRecord(DB, current.email), getFile(DB, current.email), getKeywords(DB, current.email), countKeywords(DB), getOrientation(DB, current.email)]);

  const licenseCheck = latestCheck(activity, current.licenseNumber);
  const zone = timeZoneOf(current);
  const tel = `tel:${current.phone.replace(/[^\d+]/g, "")}`;
  const followUp = resume?.findings.followUp;
  const contact: [string, React.ReactNode][] = [
    ["Phone", <a key="phone" href={tel} className={link}>{formatPhone(current.phone)}</a>],
    ["Email", <a key="email" href={`mailto:${encodeURIComponent(current.email)}`} className={link}>{current.email}</a>],
    ["Location", `${current.city ? `${current.city}, ` : ""}${licensing[current.state].name}${current.zip ? ` ${current.zip}` : ""}`],
    ...(current.licenseNumber ? [["License number", current.licenseNumber] as [string, string]] : []),
  ];

  return (
    <div className="pb-28 lg:pb-16">
      <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b border-line bg-white px-4 pt-1 pb-3 sm:px-6 lg:sticky lg:top-0 lg:z-10 lg:flex-nowrap">
        <div className="min-w-0">
          <Link href={query ? `/admin?${query}` : "/admin"} className="inline-block py-1.5 text-sm underline underline-offset-4">All candidates</Link>
          <h1 title={current.name} className="text-2xl leading-tight font-semibold tracking-[-0.03em] wrap-anywhere lg:line-clamp-2">{current.name}</h1>
          <p className="text-muted">{keyFacts(current).join(" · ")}</p>
        </div>
        <div className="flex shrink-0 items-center gap-5">
          <label className="flex items-center gap-2 text-sm font-medium">
            Status
            <StatusSelect id={current.id} name={current.name} status={current.status} className="min-h-11! px-3! font-normal" />
          </label>
          {/* On phones this stays at the bottom of the screen, within reach of a thumb. */}
          <div className="flex items-center gap-5 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-10 max-lg:border-t max-lg:border-line max-lg:bg-white max-lg:px-4 max-lg:pt-3 max-lg:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {zone && <TheirTime zone={zone} />}
            <a href={tel} className="inline-flex min-h-11 items-center justify-center border border-black bg-black px-8 text-sm font-medium text-white transition-colors hover:bg-white hover:text-black max-lg:min-h-12 max-lg:grow">Call</a>
          </div>
        </div>
      </header>

      <div className="grid max-w-[80rem] gap-x-14 gap-y-10 px-4 pt-5 sm:px-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <NoteForm action={addNote.bind(null, current.id)} />

          {sharedWith > 0 && (
            <p className="mt-6 border border-black px-4 py-3 text-sm font-medium">
              {sharedWith === 1 ? "Another candidate uses" : `${sharedWith} other candidates use`} this phone number. Check who is speaking before you use these calls.
            </p>
          )}

          <section aria-labelledby="timeline-title" className="mt-6">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
              <h2 id="timeline-title" className={`${heading} pt-2`}>Timeline</h2>
              <ActionButton action={getCalls.bind(null, current.id)} label="Check Quo for calls" busy="Checking…" />
            </div>
            <Timeline applications={[current, ...earlier]} activity={activity} calls={calls} />
            {!calls.length && (
              <p className="mt-2 text-sm leading-relaxed text-muted">Calls appear here a few minutes after you hang up, if you call from Quo with recording on. Tell people they are being recorded.</p>
            )}
          </section>
        </div>

        <aside aria-label="Candidate details" className="grid min-w-0 content-start gap-8">
          <AvailabilityPanel applicantId={id} calls={calls} />

          <section aria-labelledby="contact-title">
            <h2 id="contact-title" className={heading}>Contact</h2>
            <dl className="mt-3 grid gap-3">
              {contact.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-sm text-muted">{label}</dt>
                  <dd className="wrap-anywhere">{value}</dd>
                </div>
              ))}
            </dl>
            {licenseDigits(current.licenseNumber) && (
              <div className="mt-3">
                {licenseCheck && <p className={`mb-3 text-sm ${licenseCheck.good ? "text-muted" : "font-semibold"}`}>{licenseCheck.summary} Checked {formatDay(licenseCheck.at)}.</p>}
                <ActionButton action={checkLicense.bind(null, current.id, undefined)} label="Check with TDLR" busy="Checking…" />
              </div>
            )}
            <div className="mt-1">
              <EditDetails applicant={current} states={states} save={editApplicant.bind(null, current.id)} />
            </div>
          </section>

          <section aria-labelledby="resume-title">
            <h2 id="resume-title" className={heading}>Resume</h2>
            <ResumeFile applicantId={id} file={file} uploaded={file && formatDay(file.uploadedAt)} />
            {resume && (
              <p className="mt-4">
                <a href={`/admin/applicants/${id}/resume`} target="_blank" className={link}>Open the clean resume</a>
                <span className="block text-sm text-muted">{resume.approvedAt ? `Approved ${formatDay(resume.approvedAt)}` : "Draft, not approved"}</span>
              </p>
            )}
            {(resume || calls.length > 0 || file?.readable) && (
              <Link href={`/admin/applicants/${id}/resume/edit`} prefetch={false} className={`inline-flex min-h-11 items-center text-sm ${link}`}>{resume ? "Review and edit" : "Make a clean resume"}</Link>
            )}
          </section>

          <KeywordPanel applicantId={id} keywords={keywords} known={known.map((k) => k.word)} canRead={calls.length > 0 || !!file?.readable} />

          {(orientation || orientationOpen) && <OrientationPanel orientation={orientation} />}

          <section aria-labelledby="next-title">
            <h2 id="next-title" className={heading}>Next call</h2>
            {scheduled.length > 0 && <ul>{scheduled.map((call) => <ScheduledCallRow key={call.id} call={call} />)}</ul>}
            {followUp && !scheduled.length && (
              <p className="mt-3 text-sm leading-relaxed text-muted">From the call on {formatDay(followUp.sources[0].startedAt)}: {followUp.text}</p>
            )}
            <details>
              <summary className={`min-h-11 cursor-pointer py-3 text-sm ${link}`}>Schedule a call</summary>
              <ScheduleForm applicantId={id} />
            </details>
          </section>

          <details>
            <summary className={`min-h-11 cursor-pointer py-3 text-sm ${link}`}>Delete this candidate</summary>
            <p className="leading-relaxed text-muted">This removes their information, earlier applications, calls, resume, orientation progress, and notes. It can’t be undone.</p>
            <form action={removeApplicant.bind(null, id)} className="mt-3">
              <button type="submit" className="min-h-11 cursor-pointer border border-black px-5 text-sm font-medium transition-colors hover:bg-black hover:text-white">Delete permanently</button>
            </form>
          </details>
        </aside>
      </div>
    </div>
  );
}

/** One line about who this is. Leaves out anything we don't know. */
function keyFacts({ city, state, licensed, yearsExperience: years, languages }: Applicant) {
  return [
    city ? `${city}, ${state}` : licensing[state].name,
    licensed !== null && (licensed ? "Licensed" : "No license"),
    years !== null && (years ? `${formatYears(years)} of experience` : "No experience"),
    languages && formatLanguages(languages),
  ].filter(Boolean);
}
