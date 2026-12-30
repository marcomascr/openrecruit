"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { changeStatus, removeApplicants } from "@/app/admin/actions";
import type { ListedApplicant } from "@/lib/applicants";
import { formatLicensed, availabilityNames, formatExperience, formatLanguages, summarize } from "@/lib/application";
import { formatMiles } from "@/lib/format";
import { licensing } from "@/lib/licensing";
import type { Sort, SortKey } from "@/lib/sorting";
import { heardNames } from "@/lib/source";
import { makeKeywords } from "@/app/admin/keyword-actions";
import { Words } from "./Board";
import { Picker } from "./Picker";
import { statusOptions, StatusSelect } from "./StatusSelect";

type Props = {
  applicants: (ListedApplicant & { applied: string; called: string | null; matched: string[] })[];
  /** How many keywords are being looked for. */
  wanted: number;
  /** The ZIP code distances are measured from, when that filter is on. */
  near: string | null;
  /** Carried into each profile link, so "All applicants" returns to this same view. */
  query: string;
  sorts: Sort[];
  sortHrefs: Record<SortKey, string>;
};

const barButton = "min-h-10 cursor-pointer border border-white px-4 text-[0.8125rem] font-medium transition-colors hover:bg-white hover:text-black disabled:opacity-50";

export function ApplicantTable({ applicants, wanted, near, query, sorts, sortHrefs }: Props) {
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
  const [newStatus, setNewStatus] = useState("new");
  const [failed, setFailed] = useState(false);
  /** How reading for keywords is going, or how it went. */
  const [reading, setReading] = useState("");
  const [pending, startTransition] = useTransition();
  const dialog = useRef<HTMLDialogElement>(null);
  // Only people still in the list count, even if some have just moved out of it.
  const ids = applicants.filter((a) => selected.has(a.id)).map((a) => a.id);
  const people = ids.length === 1 ? "1 candidate" : `${ids.length} candidates`;

  const toggle = (id: number) => {
    const next = new Set(selected);
    if (!next.delete(id)) next.add(id);
    setSelected(next);
    setReading("");
  };
  const run = (work: () => Promise<void>) =>
    startTransition(async () => {
      setFailed(false);
      try {
        await work();
        setSelected(new Set());
      } catch {
        setFailed(true);
      }
    });

  // One at a time, because each one is a separate question to the AI.
  const readAll = () =>
    startTransition(async () => {
      setFailed(false);
      let [done, nothing, missed] = [0, 0, 0];
      for (const [i, id] of ids.entries()) {
        setReading(`Reading ${i + 1} of ${ids.length}…`);
        const result = await makeKeywords(id).catch(() => null);
        if (result?.ok) done++;
        else if (result && "nothing" in result && result.nothing) nothing++;
        else missed++;
      }
      setReading([`Read ${done} of ${ids.length}.`, nothing && `${nothing} had no resume or call.`, missed && `${missed} didn’t work. Try again.`].filter(Boolean).join(" "));
    });

  const { key: sort, dir } = sorts[0];
  const heading = (key: SortKey, label: string, className = "") => (
    <th scope="col" aria-sort={sort === key ? (dir === "asc" ? "ascending" : "descending") : undefined} className={`py-2 pr-4 font-medium ${className}`}>
      <Link href={sortHrefs[key]} prefetch={false} scroll={false} className="inline-flex min-h-8 items-center gap-1 underline-offset-4 hover:underline">
        {label}
        {sort === key && <span aria-hidden="true">{dir === "asc" ? "↑" : "↓"}</span>}
      </Link>
    </th>
  );

  return (
    <>
      <table className="w-full border-collapse text-left text-[0.8125rem]">
        <thead className="border-b border-line text-muted lg:sticky lg:top-0 lg:z-[1] lg:border-b-0 lg:bg-white lg:shadow-[inset_0_-1px_0_var(--color-line)]">
          <tr>
            <th scope="col" className="w-10 min-w-10 py-2 pr-4">
              <input
                type="checkbox"
                aria-label="Select everyone on this page"
                checked={ids.length === applicants.length}
                ref={(el) => { if (el) el.indeterminate = ids.length > 0 && ids.length < applicants.length; }}
                onChange={() => setSelected(new Set(ids.length === applicants.length ? [] : applicants.map((a) => a.id)))}
                className="block size-5 cursor-pointer accent-black"
              />
            </th>
            {heading("name", "Candidate")}
            <th scope="col" className="hidden py-2 pr-4 font-medium min-[100rem]:table-cell">Phone</th>
            {heading("state", "State", "hidden xl:table-cell")}
            {heading("license", "License", "hidden xl:table-cell")}
            {heading("experience", "Experience", "hidden xl:table-cell")}
            {heading("availability", "Availability", "hidden min-[85rem]:table-cell")}
            {near && heading("distance", "Distance", "hidden sm:table-cell")}
            {heading("applied", "Applied", "hidden sm:table-cell")}
            {heading("status", "Status")}
          </tr>
        </thead>
        <tbody>
          {applicants.map((a) => (
            <tr key={a.id} className="border-b border-line align-top hover:bg-paper has-[input:checked]:bg-paper">
              <td className="py-3.5 pr-4">
                <input type="checkbox" aria-label={`Select ${a.name}`} checked={selected.has(a.id)} onChange={() => toggle(a.id)} className="block size-5 cursor-pointer accent-black" />
              </td>
              <td className="max-w-0 min-w-0 py-3 pr-4 xl:w-[30%]">
                <Link href={`/admin/applicants/${a.id}${query ? `?${new URLSearchParams({ back: query })}` : ""}`} prefetch={false} className="block truncate font-medium underline-offset-4 hover:underline">{a.name}</Link>
                <span className="block truncate text-muted">{a.email}</span>
                {wanted > 0 && (
                  <>
                    {wanted > 1 && <span className="mt-1 block font-medium">Matches {a.matched.length} of {wanted} keywords</span>}
                    <Words words={a.keywords} matched={a.matched} />
                  </>
                )}
                {a.miles !== null && <span className="block font-medium sm:hidden">{formatMiles(a.miles)} away</span>}
                <span className="block text-muted xl:hidden">{a.city && `${a.city}, `}{a.state}, {summarize(a)}{a.languages && `, ${formatLanguages(a.languages)}`}</span>
              </td>
              <td className="hidden py-3 pr-4 whitespace-nowrap min-[100rem]:table-cell">
                {a.phone}
                {a.languages && <span className="block text-muted">{formatLanguages(a.languages)}</span>}
              </td>
              <td className="hidden py-3 pr-4 xl:table-cell">
                {licensing[a.state].name}
                {a.city && <span className="block text-muted">{a.city}</span>}
              </td>
              <td className="hidden max-w-40 py-3 pr-4 xl:table-cell">
                {formatLicensed(a.licensed)}
                {a.licenseNumber && <span className="block truncate text-muted">{a.licenseNumber}</span>}
              </td>
              <td className="hidden py-3 pr-4 whitespace-nowrap xl:table-cell">{formatExperience(a.yearsExperience)}</td>
              <td className="hidden py-3 pr-4 whitespace-nowrap min-[85rem]:table-cell">
                {a.availability ? availabilityNames[a.availability] : <span className="text-muted">Unknown</span>}
                {a.called && <span className="block text-muted">Called {a.called}</span>}
              </td>
              {near && <td className="hidden py-3 pr-4 whitespace-nowrap sm:table-cell">{a.miles !== null && formatMiles(a.miles)}</td>}
              <td className="hidden max-w-36 py-3 pr-4 whitespace-nowrap sm:table-cell">
                {a.applied}
                <span className="block truncate text-muted">{a.heardFrom ? heardNames[a.heardFrom] : a.utmSource}</span>
              </td>
              <td className="w-px py-2"><StatusSelect id={a.id} name={a.name} status={a.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>

      {ids.length > 0 && (
        <div role="region" aria-label="Selected candidates" className="sticky bottom-0 z-10 -mx-4 mt-4 flex flex-wrap items-center gap-3 bg-ink px-4 py-3 text-white sm:mx-0">
          <p className="mr-auto text-[0.8125rem] font-medium" role="status">{failed ? "That didn’t save. Try again." : reading || `${people} selected`}</p>
          <div className="flex gap-2">
            <Picker label="New status" value={newStatus} options={statusOptions} onChange={setNewStatus} className="min-h-10! w-28" />
            <button type="button" disabled={pending} onClick={() => run(() => changeStatus(ids, newStatus))} className={barButton}>Set status</button>
          </div>
          <button type="button" disabled={pending} onClick={readAll} className={barButton}>Generate keywords</button>
          <button type="button" disabled={pending} onClick={() => dialog.current?.showModal()} className={barButton}>Delete</button>
        </div>
      )}

      <dialog ref={dialog} aria-labelledby="delete-title" className="m-auto w-[min(28rem,calc(100%-2rem))] bg-white p-6 text-black backdrop:bg-black/60">
        <h2 id="delete-title" className="text-xl font-semibold tracking-[-0.02em]">Delete {people}?</h2>
        <p className="mt-3 leading-relaxed text-muted">This removes their information, earlier applications, calls, resumes, and notes. It can’t be undone.</p>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" autoFocus onClick={() => dialog.current?.close()} className="min-h-11 cursor-pointer border border-black px-5 text-[0.8125rem] font-medium">Cancel</button>
          <button
            type="button"
            onClick={() => {
              dialog.current?.close();
              run(() => removeApplicants(ids));
            }}
            className="min-h-11 cursor-pointer border border-black bg-black px-5 text-[0.8125rem] font-medium text-white"
          >
            Delete {people}
          </button>
        </div>
      </dialog>
    </>
  );
}
