"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { matchJob } from "@/app/admin/keyword-actions";
import { parseFilters, toQuery } from "@/lib/filters";
import type { KeywordCount } from "@/lib/keywords";
import { defaultSorts } from "@/lib/sorting";

/** Turns a job description into keywords, then ranks candidates by how many they have. */
export function MatchJob() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [words, setWords] = useState<KeywordCount[]>([]);
  const [off, setOff] = useState<ReadonlySet<string>>(new Set());
  const [problem, setProblem] = useState("");
  const [pending, startTransition] = useTransition();
  const chosen = words.filter((w) => !off.has(w.word)).map((w) => w.word);

  function show() {
    const now = parseFilters(new URLSearchParams(window.location.search));
    const next = { ...now, keywords: chosen, match: "any" as const, page: 1 };
    router.push(`/admin?${toQuery({ ...next, sorts: defaultSorts(next) })}`, { scroll: false });
    dialog.current?.close();
  }

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="min-h-9 cursor-pointer border border-black px-3.5 text-[0.8125rem] font-medium transition-colors hover:bg-black hover:text-white">Match a job</button>
      <dialog ref={dialog} aria-labelledby="match-title" className="m-auto max-h-[calc(100dvh-2rem)] w-[min(40rem,calc(100%-2rem))] overflow-y-auto bg-white p-6 text-black backdrop:bg-black/60">
        <div className="flex items-start justify-between gap-4">
          <h2 id="match-title" className="text-lg font-semibold tracking-[-0.02em]">Match a job</h2>
          <button type="button" onClick={() => dialog.current?.close()} className="min-h-8 cursor-pointer text-sm underline underline-offset-4">Close</button>
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const text = String(new FormData(event.currentTarget).get("job"));
            setProblem("");
            startTransition(async () => {
              const result = await matchJob(text).catch(() => ({ message: "That didn’t work. Try again." }));
              if ("message" in result) return setProblem(result.message);
              setWords(result.words);
              // Words nobody has yet can't help rank anyone.
              setOff(new Set(result.words.filter((w) => !w.n).map((w) => w.word)));
            });
          }}
        >
          <label htmlFor="job" className="mt-3 block text-sm leading-relaxed text-muted">Paste a job description. Candidates are ranked by how many of its keywords they have.</label>
          <textarea id="job" name="job" rows={7} maxLength={20_000} className="mt-3 block w-full resize-y rounded-none border border-[#767676] bg-white p-3 text-base sm:text-sm" />
          <button type="submit" disabled={pending} className={`mt-3 min-h-11 cursor-pointer border border-black px-5 text-sm font-medium transition-colors disabled:cursor-wait disabled:opacity-60 ${words.length ? "hover:bg-black hover:text-white" : "bg-black text-white hover:bg-white hover:text-black"}`}>{pending ? "Reading the job…" : words.length ? "Read it again" : "Find keywords"}</button>
          <p role="status" className="mt-2 text-sm font-semibold empty:hidden">{problem}</p>
        </form>
        {words.length > 0 && (
          <div className="mt-6 border-t border-line pt-5">
            <h3 className="text-sm font-medium">Keywords in this job</h3>
            <p className="mt-1 text-sm text-muted">Click one to leave it out. The number is how many candidates have it.</p>
            <div className="mt-3 flex flex-wrap gap-2 text-[0.8125rem]">
              {words.map(({ word, n }) => (
                <button
                  key={word}
                  type="button"
                  aria-pressed={!off.has(word)}
                  onClick={() => { const next = new Set(off); if (!next.delete(word)) next.add(word); setOff(next); }}
                  className="min-h-9 cursor-pointer border border-[#767676] px-3 text-muted hover:border-black aria-pressed:border-black aria-pressed:bg-black aria-pressed:text-white"
                >
                  {word} <span className="tabular-nums">{n}</span>
                </button>
              ))}
            </div>
            <button type="button" disabled={!chosen.length} onClick={show} className="mt-5 min-h-11 cursor-pointer border border-black bg-black px-5 text-sm font-medium text-white transition-colors hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:opacity-50">Show candidates</button>
            {!chosen.length && <p className="mt-2 text-sm text-muted">No candidate has these keywords yet. Add resumes or generate keywords first.</p>}
          </div>
        )}
      </dialog>
    </>
  );
}
