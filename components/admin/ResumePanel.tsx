import { addNote } from "@/app/admin/actions";
import { makeResume } from "@/app/admin/call-actions";
import type { Applicant } from "@/lib/applicants";
import type { Finding, Resume } from "@/lib/calls";
import type { ResumeFile } from "@/lib/resume-files";
import { formatDay } from "@/lib/format";
import { ActionButton } from "./ActionButton";
import { ResumeEditor } from "./ResumeEditor";

type Props = { applicant: Applicant; resume: Resume | null; file: ResumeFile | null };

export function ResumePanel({ applicant, resume, file }: Props) {
  const readable = !!file?.readable;
  const missing = readable && resume !== null && resume.findings.file !== file.uploadedAt;

  async function saveNotes() {
    "use server";
    const form = new FormData();
    form.set("note", resume?.findings.notes ?? "");
    await addNote(applicant.id, form);
    return { ok: true, message: "Added to the timeline." };
  }

  if (!readable && !resume) return <p className="max-w-xl leading-relaxed text-muted">A clean resume is made from the resume file. Add a file for {applicant.name}, then make one here.</p>;

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <p className="max-w-xl pt-2 leading-relaxed text-muted">
          {!resume
            ? `The resume file can be turned into a clean resume. You can edit the draft before you approve it.`
            : missing
              ? <span className="font-semibold text-black">There’s a newer resume file. Make a new resume to include it.</span>
              : "Read the draft against the list of things to check, then approve it."}
        </p>
        {readable && (
          <ActionButton
            action={makeResume.bind(null, applicant.id, false)}
            label={resume ? "Make a new resume" : "Make clean resume"}
            busy="Reading the file…"
            confirm={resume ? "This replaces the current resume, including your edits. Continue?" : undefined}
            primary={!resume}
          />
        )}
      </div>

      {resume && (
        <div className="mt-8 grid gap-12 xl:grid-cols-2 xl:gap-16">
          <ResumeEditor
            // Starts over only when a new resume is made.
            key={resume.findings.madeAt}
            applicantId={applicant.id}
            resume={resume}
            approved={resume.approvedAt && `Approved ${formatDay(resume.approvedAt)} by ${resume.approvedBy}`}
          />
          <div className="min-w-0">
            <h2 className="font-medium">Check before you approve</h2>
            {resume.findings.checks.length ? <Findings items={resume.findings.checks} /> : <p className="mt-2 text-muted">Nothing stood out. Still read it through, because the AI can miss things.</p>}

            <h2 className="mt-8 font-medium">Notes</h2>
            <p className="mt-2 mb-4 border border-line bg-paper p-4 text-sm leading-relaxed break-words whitespace-pre-line">{resume.findings.notes}</p>
            <ActionButton action={saveNotes} label="Add to notes" busy="Adding…" />

            <details className="mt-8 border-t border-line pt-2">
              <summary className="min-h-11 cursor-pointer py-2.5 font-medium">Where each detail came from</summary>
              <Findings items={resume.findings.items} />
            </details>
          </div>
        </div>
      )}
    </>
  );
}

/** Quotes come from the resume file, never from the AI. */
function Findings({ items }: { items: Finding[] }) {
  return (
    <ul className="mt-2 border-t border-line">
      {items.map((item, i) => (
        <li key={i} className="border-b border-line py-3">
          <p className="leading-relaxed break-words">{item.text}</p>
          {item.sources.map((s, n) => (
            <p key={n} className="mt-1 text-sm leading-relaxed break-words text-muted">Resume file: “{s.text}”</p>
          ))}
        </li>
      ))}
    </ul>
  );
}
