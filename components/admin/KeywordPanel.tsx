"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { dropKeyword, makeKeywords, saveKeyword } from "@/app/admin/keyword-actions";
import type { Keyword } from "@/lib/keywords";
import { ActionButton } from "./ActionButton";

type Props = { applicantId: number; keywords: Keyword[]; /** Used on other candidates, offered while typing. */ known: string[]; /** Whether there is a resume or call to read. */ canRead: boolean };

export function KeywordPanel({ applicantId, keywords, known, canRead }: Props) {
  const form = useRef<HTMLFormElement>(null);
  const [problem, setProblem] = useState("");
  const [pending, startTransition] = useTransition();
  return (
    <section aria-labelledby="keywords-title">
      <h2 id="keywords-title" className="text-lg font-semibold tracking-[-0.02em]">Keywords</h2>
      {keywords.length ? (
        <ul className="mt-3 flex flex-wrap gap-1.5 text-[0.8125rem]">
          {keywords.map(({ word, quote }) => (
            <li key={word} title={quote ? `“${quote}”` : undefined} className="flex border border-[#767676]">
              <Link href={`/admin?${new URLSearchParams({ kw: word })}`} prefetch={false} aria-label={`Everyone with ${word}`} className="py-1.5 pl-2.5 wrap-anywhere underline-offset-4 hover:underline">{word}</Link>
              <button type="button" disabled={pending} aria-label={`Remove ${word}`} onClick={() => startTransition(() => dropKeyword(applicantId, word).catch(() => setProblem("That didn’t save. Try again.")))} className="min-w-7 cursor-pointer text-muted hover:text-black">×</button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-muted">{canRead ? "None yet" : "Add a resume or a call to generate keywords, or type your own."}</p>
      )}
      <form
        ref={form}
        onSubmit={(event) => {
          event.preventDefault();
          const word = String(new FormData(event.currentTarget).get("word"));
          startTransition(async () => {
            const result = await saveKeyword(applicantId, word).catch(() => ({ ok: false, message: "That didn’t save. Try again." }));
            setProblem(result.message);
            if (result.ok) form.current?.reset();
          });
        }}
        className="mt-3 flex gap-2"
      >
        <input name="word" aria-label="Add a keyword" placeholder="Add a keyword" list="known-keywords" maxLength={40} autoComplete="off" className="min-h-11 min-w-0 grow rounded-none border border-[#767676] bg-white px-3 text-base placeholder:text-muted sm:text-sm" />
        <datalist id="known-keywords">{known.map((word) => <option key={word} value={word} />)}</datalist>
        <button type="submit" disabled={pending} className="min-h-11 cursor-pointer border border-black px-4 text-sm font-medium transition-colors hover:bg-black hover:text-white disabled:opacity-60">Add</button>
      </form>
      <p role="status" className="mt-2 text-sm font-semibold empty:hidden">{problem}</p>
      {canRead && <div className="mt-3"><ActionButton action={makeKeywords.bind(null, applicantId)} label={keywords.some((k) => k.quote) ? "Generate again" : "Generate keywords"} busy="Reading…" /></div>}
    </section>
  );
}
