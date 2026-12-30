"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { dropFile, makeKeywords } from "@/app/admin/keyword-actions";
import type { ResumeFile as File } from "@/lib/resume-files";

const MAX_BYTES = 10_000_000;
const link = "min-h-11 cursor-pointer underline underline-offset-4 disabled:cursor-wait disabled:text-muted";

/** The file someone sent. Adding one also reads it for keywords. */
export function ResumeFile({ applicantId, file: saved, uploaded }: { applicantId: number; file: File | null; uploaded: string | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  /** What is happening now, or "". */
  const [step, setStep] = useState("");
  const [problem, setProblem] = useState("");
  const [over, setOver] = useState(false);
  const pending = step !== "";
  /** Shown until the page catches up, which is after the keywords are done. */
  const [added, setAdded] = useState<Pick<File, "name" | "readable"> | null>(null);
  const [seen, setSeen] = useState(saved);
  if (saved !== seen) {
    setSeen(saved);
    if (!pending) setAdded(null);
  }
  const file = added ?? saved;

  async function upload(chosen: globalThis.File | undefined) {
    if (!chosen || pending) return;
    setProblem("");
    if (!/\.(pdf|docx)$/i.test(chosen.name)) return setProblem("Choose a PDF or a Word file that ends in .docx.");
    if (chosen.size > MAX_BYTES) return setProblem("That file is over 10 MB. Save a smaller copy and try again.");
    setStep("Uploading…");
    try {
      const response = await fetch(`/admin/applicants/${applicantId}/file`, { method: "PUT", body: chosen, headers: { "X-File-Name": encodeURIComponent(chosen.name) } });
      if (response.redirected) return setProblem("You’re signed out. Sign in and try again.");
      const result = (await response.json()) as { ok: boolean; message?: string; name?: string; readable?: boolean };
      if (!result.ok) return setProblem(result.message ?? "The file couldn’t be saved. Try again.");
      setAdded({ name: result.name ?? chosen.name, readable: result.readable ?? true });
      if (!result.readable) return;
      setStep("Finding keywords…");
      const found = await makeKeywords(applicantId);
      if (!found.ok) setProblem(`The resume is saved. ${found.message}`);
    } catch {
      setProblem("The upload didn’t finish. Check your connection and try again.");
    } finally {
      setStep("");
      router.refresh();
    }
  }

  async function remove() {
    if (!file || !window.confirm(`Delete ${file.name}? It can’t be undone.`)) return;
    setStep("Deleting…");
    const result = await dropFile(applicantId).catch(() => ({ ok: false, message: "That didn’t work. Try again." }));
    setProblem(result.message);
    if (result.ok) setAdded(null);
    setStep("");
  }

  return (
    <div
      onDragOver={(event) => { if (event.dataTransfer.types.includes("Files")) { event.preventDefault(); setOver(true); } }}
      onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false); }}
      onDrop={(event) => { event.preventDefault(); setOver(false); upload(event.dataTransfer.files[0]); }}
      className={`mt-3 border p-4 ${over ? "border-black bg-paper" : file ? "border-line" : "border-dashed border-[#767676]"}`}
    >
      {file ? (
        <>
          <a href={`/admin/applicants/${applicantId}/file`} target="_blank" className="font-medium wrap-anywhere underline underline-offset-4">{file.name}</a>
          <p className="text-sm text-muted">Added {added ? "just now" : uploaded}</p>
          {!file.readable && <p className="mt-2 text-sm font-medium">We couldn’t read any text in this file. It may be a scan. You can still open it, but search and keywords won’t use it.</p>}
        </>
      ) : (
        <p className="text-sm text-muted">Drop a PDF or Word file here, or choose one. Up to 10 MB.</p>
      )}
      <input ref={input} id="resume-file" type="file" aria-label="Resume file" accept=".pdf,.docx" hidden onChange={(event) => { upload(event.target.files?.[0]); event.target.value = ""; }} />
      <div className="mt-1 flex gap-5 text-sm">
        <button type="button" disabled={pending} onClick={() => input.current?.click()} className={link}>{pending ? step : file ? "Replace" : "Choose a file"}</button>
        {file && !pending && (
          <button type="button" onClick={remove} className={link}>Remove</button>
        )}
      </div>
      <p role="status" className="text-sm font-semibold empty:hidden">{problem}</p>
    </div>
  );
}
