"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { saveResume, type CallResult } from "@/app/admin/call-actions";
import type { Resume } from "@/lib/calls";

export function ResumeEditor({ applicantId, resume, approved }: { applicantId: number; resume: Resume; approved: string | null }) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<CallResult | null>(null);
  const [changed, setChanged] = useState(false);
  const text = useRef<HTMLTextAreaElement>(null);

  // Shows what another admin saved, unless there are edits here that would be lost.
  useEffect(() => {
    if (!changed && text.current) text.current.value = resume.body;
  }, [changed, resume.body]);

  const button = "min-h-11 cursor-pointer border border-black px-5 text-sm font-medium transition-colors disabled:opacity-60";
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
        startTransition(async () => {
          const outcome = await saveResume(applicantId, data).catch(() => ({ ok: false, message: "The resume wasn’t saved. Try again." }));
          setResult(outcome);
          if (outcome.ok) setChanged(false);
        });
      }}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <label htmlFor="resume-body" className="font-medium">Resume</label>
        <span className="text-sm text-muted">{changed ? "Not saved yet" : (approved ?? "Draft, not approved")}</span>
      </div>
      <textarea
        ref={text}
        id="resume-body"
        name="body"
        required
        maxLength={20000}
        rows={22}
        defaultValue={resume.body}
        onChange={() => setChanged(true)}
        aria-describedby="resume-help"
        className="mt-2 block w-full rounded-none border border-[#767676] bg-white p-4 text-base leading-relaxed sm:text-sm"
      />
      <p id="resume-help" className="mt-2 text-sm text-muted">Lines that start with ## are headings, and lines that start with - are bullets.</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" name="intent" value="approve" disabled={pending} className={`${button} bg-black text-white hover:bg-white hover:text-black`}>Approve resume</button>
        <button type="submit" name="intent" value="save" disabled={pending} className={`${button} hover:bg-black hover:text-white`}>Save draft</button>
        {!changed && <a href={`/admin/applicants/${applicantId}/resume`} target="_blank" className="inline-flex min-h-11 items-center px-2 text-sm underline underline-offset-4">Print or save as PDF</a>}
      </div>
      <p role="status" className={`mt-2 text-sm empty:hidden ${result?.ok ? "text-muted" : "font-semibold"}`}>{pending ? "Saving…" : result?.message}</p>
    </form>
  );
}
