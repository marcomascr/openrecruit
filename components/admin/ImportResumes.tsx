"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { importCandidate } from "@/app/admin/import-actions";
import { makeResume } from "@/app/admin/call-actions";
import { makeKeywords } from "@/app/admin/keyword-actions";
import { importSources, type ImportRow, type ImportSource } from "@/lib/import";
import { inputClass, submitClass } from "../formStyles";

type Row = ImportRow & {
  key: number;
  file: { name: string; data: string };
  chosen: boolean;
  /** Set once they are a candidate. */
  id?: number;
  status?: string;
};
const field = inputClass.replace("mt-2", "mt-1").replace("min-h-12", "min-h-10").replace("text-base", "text-base sm:text-sm");
const fields = [["name", "Name"], ["email", "Email"], ["phone", "Phone"], ["zip", "ZIP code"]] as const;
const count = (n: number) => `${n} ${n === 1 ? "candidate" : "candidates"}`;

/** Reads the file that `npm run resumes` makes. Null when it is something else. */
function readRows(text: string): Row[] | null {
  try {
    const { people } = JSON.parse(text) as { people: Record<string, unknown>[] };
    const say = (value: unknown) => (typeof value === "string" ? value : "");
    return people.map((p, key) => {
      const file = p.file as { name: string; data: string };
      if (typeof file.name !== "string" || typeof file.data !== "string") throw new Error();
      return { key, name: say(p.name), email: say(p.email), phone: say(p.phone), zip: say(p.zip), city: say(p.city), state: say(p.state), file: { name: file.name, data: file.data }, chosen: true };
    });
  } catch {
    return null;
  }
}

const bytesOf = (data: string) => Uint8Array.from(atob(data), (c) => c.charCodeAt(0));

export function ImportResumes({ states }: { states: { code: string; name: string }[] }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [source, setSource] = useState<ImportSource | "">("");
  const [contacted, setContacted] = useState(false);
  const [problem, setProblem] = useState("");
  const [step, setStep] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const running = step !== "";

  useEffect(() => {
    if (!running) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [running]);

  const change = (key: number, values: Partial<Row>) => setRows((all) => all.map((r) => (r.key === key ? { ...r, ...values } : r)));
  const waiting = rows.filter((r) => !r.id);
  const chosen = waiting.filter((r) => r.chosen);
  const noPlace = waiting.filter((r) => !r.zip && !r.state);

  async function open(file: File | undefined) {
    if (!file) return;
    const found = readRows(await file.text().catch(() => ""));
    if (!found?.length) {
      setProblem(found ? "There’s nobody in that file yet." : "That isn’t the file the resume script makes. Choose recruiter-candidates.json.");
      return;
    }
    setProblem("");
    setRows(found);
  }

  async function attach(row: Row, id: number) {
    const response = await fetch(`/admin/applicants/${id}/file`, { method: "PUT", body: bytesOf(row.file.data), headers: { "X-File-Name": encodeURIComponent(row.file.name) } });
    const saved = response.redirected ? { ok: false } : ((await response.json()) as { ok: boolean; readable?: boolean });
    if (!saved.ok) return "Added, but the resume wasn’t saved. Add it on their page.";
    if (!saved.readable) return "Added. The resume has no text to search.";
    const words = await makeKeywords(id);
    const draft = await makeResume(id, true);
    const without = [!words.ok && "keywords", !draft.ok && "a clean resume"].filter(Boolean).join(" or ");
    return without ? `Added, but without ${without}. Make them on their page.` : "Added";
  }

  async function add() {
    if (!source) return setProblem("Choose where they came from.");
    setProblem("");
    let added = 0;
    for (const [i, row] of chosen.entries()) {
      setStep(`Adding ${i + 1} of ${chosen.length}…`);
      try {
        const { name, email, phone, zip, city, state } = row;
        const done = await importCandidate({ name, email, phone, zip: zip.trim(), city, state }, source, contacted);
        if (done.result === "problem") change(row.key, { status: done.message });
        else if (done.result === "known") change(row.key, { id: done.id, status: "Already a candidate, not changed" });
        else {
          added++;
          change(row.key, { id: done.id, status: "Added. Saving the resume…" });
          const status = await attach(row, done.id).catch(() => "Added, but the resume wasn’t saved. Add it on their page.");
          change(row.key, { status });
        }
      } catch {
        change(row.key, { status: "Not finished. Check your connection, then try again." });
      }
    }
    setStep("");
    setProblem(`${count(added)} added.`);
  }

  return (
    <>
      <p className="max-w-2xl leading-relaxed text-muted">
        The resume script adds people by itself. Anyone with something missing waits in <code className="text-black">recruiter-candidates.json</code>, in the folder it watches. Choose that file here to finish them. Nothing is saved until you press Add. No email is sent to anyone.
      </p>
      <input ref={input} type="file" aria-label="Resume script file" accept=".json,application/json" hidden onChange={(event) => { open(event.target.files?.[0]); event.target.value = ""; }} />
      <button type="button" disabled={running} onClick={() => input.current?.click()} className={`mt-5 ${rows.length ? "min-h-11 cursor-pointer underline underline-offset-4" : `${submitClass} cursor-pointer`}`}>{rows.length ? "Choose another file" : "Choose File"}</button>

      {rows.length > 0 && (
        <>
          <div className="mt-5 grid max-w-4xl gap-x-6 gap-y-5 border-t border-line pt-5 sm:grid-cols-3">
            <label className="font-medium">
              Where they came from
              <select value={source} disabled={running} onChange={(event) => setSource(event.target.value as ImportSource | "")} className={`${inputClass} font-normal`}>
                <option value="">Choose one</option>
                {Object.entries(importSources).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label className="font-medium">
              Have you contacted them?
              <select value={contacted ? "yes" : "no"} disabled={running} onChange={(event) => setContacted(event.target.value === "yes")} className={`${inputClass} font-normal`}>
                <option value="no">No</option>
                <option value="yes">Yes, all of them</option>
              </select>
            </label>
            {noPlace.length > 0 && (
              <label className="font-medium">
                State for the {noPlace.length} without one
                <select value="" disabled={running} onChange={(event) => { const state = event.target.value; setRows((all) => all.map((r) => (!r.id && !r.zip && !r.state ? { ...r, state } : r))); }} className={`${inputClass} font-normal`}>
                  <option value="">Choose one</option>
                  {states.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
                </select>
              </label>
            )}
          </div>

          <ul className="mt-6 border-t border-line">
            {rows.map((r) => {
              const who = r.name || r.file.name;
              return (
                <li key={r.key} className="border-b border-line py-3">
                  {r.id ? (
                    <p><Link href={`/admin/applicants/${r.id}`} prefetch={false} target="_blank" className="font-medium underline underline-offset-4">{who}</Link> <span className="text-muted">{r.status}</span></p>
                  ) : (
                    <div role="group" aria-label={who} className="grid grid-cols-2 items-end gap-x-3 gap-y-2 lg:grid-cols-[1.25rem_1.2fr_1.6fr_1fr_6rem_10rem]">
                      <input type="checkbox" aria-label={`Add ${who}`} checked={r.chosen} disabled={running} onChange={(event) => change(r.key, { chosen: event.target.checked })} className="size-5 accent-black max-lg:col-span-2 lg:mb-2.5" />
                      {fields.map(([name, label]) => (
                        <label key={name} className="min-w-0 text-sm text-muted max-lg:last-of-type:col-span-1">
                          {label}
                          <input value={r[name]} disabled={running} aria-invalid={(name === "zip" ? !r.zip && !r.state : !r[name]) || undefined} inputMode={name === "zip" ? "numeric" : undefined} onChange={(event) => change(r.key, { [name]: event.target.value, status: undefined })} className={field} />
                        </label>
                      ))}
                      <label className="min-w-0 text-sm text-muted">
                        State
                        <select value={r.state} disabled={running} aria-invalid={(!r.zip && !r.state) || undefined} onChange={(event) => change(r.key, { state: event.target.value, city: "", status: undefined })} className={field}>
                          <option value="">Choose one</option>
                          {states.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
                        </select>
                      </label>
                      <p className="col-span-full text-sm text-muted wrap-anywhere lg:col-start-2">{r.file.name}{r.status && <strong className="ml-3 font-medium text-black">{r.status}</strong>}</p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}

      <p role="status" className="mt-5 font-medium empty:hidden">{step || problem}</p>
      {waiting.length > 0 && (
        <>
          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-muted">License, experience, and languages are saved as unknown. Get each person’s OK before you share their details with contractors.</p>
          <button type="button" disabled={running || !chosen.length} onClick={add} className={`${submitClass} mt-4 cursor-pointer`}>{running ? step : `Add ${count(chosen.length)}`}</button>
        </>
      )}
    </>
  );
}
