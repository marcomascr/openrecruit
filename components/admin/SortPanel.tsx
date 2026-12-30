"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { parseFilters, toQuery } from "@/lib/filters";
import { canSort, MAX_SORTS, presets, sameSorts, sortNames, type Sort, type SortContext, type SortKey } from "@/lib/sorting";
import { Picker } from "./Picker";

const describe = ({ key, dir }: Sort) => `${sortNames[key].label}, ${sortNames[key][dir].replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}`;

/** Sorts by up to three things at once. The order lives in the address, so a view can be bookmarked. */
export function SortPanel({ sorts, near, keywords, match }: { sorts: Sort[] } & SortContext) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const context = { near, keywords, match };
  const ready = presets(context);
  const current = ready.find((p) => sameSorts(p.sorts, sorts));
  const keys = (Object.keys(sortNames) as SortKey[]).filter((key) => canSort(key, context));
  const unused = keys.filter((key) => !sorts.some((s) => s.key === key));

  const apply = (next: Sort[]) => {
    const query = toQuery({ ...parseFilters(new URLSearchParams(window.location.search)), sorts: next, page: 1 });
    startTransition(() => router.replace(query ? `/admin?${query}` : "/admin", { scroll: false }));
  };
  const change = (index: number, next: Sort) => apply(sorts.map((s, i) => (i === index ? next : s)));

  return (
    <details className="mx-4 shrink-0 border-b border-line text-[0.8125rem] sm:mx-6">
      <summary className="min-h-10 cursor-pointer py-2.5">
        <span className="font-medium">Sort:</span> {current?.name ?? sorts.map(describe).join(", then ")}
        <span role="status" className="ml-2 text-muted">{pending ? "Updating…" : ""}</span>
      </summary>
      <div className="grid gap-4 pt-1 pb-4">
        <div role="group" aria-label="Ready-made orders" className="flex flex-wrap gap-2">
          {ready.map((p) => (
            <button key={p.name} type="button" aria-pressed={p === current} onClick={() => apply(p.sorts)} className="min-h-10 cursor-pointer border border-[#767676] px-3 hover:border-black aria-pressed:border-black aria-pressed:bg-black aria-pressed:text-white">
              {p.name}
            </button>
          ))}
        </div>
        <ol className="grid gap-2">
          {sorts.map((s, i) => (
            <li key={s.key} className="flex flex-wrap items-center gap-2">
              <span className="w-14 text-muted">{i ? "Then by" : "Sort by"}</span>
              <Picker label={i ? `Then by, ${i + 1}` : "Sort by"} value={s.key} onChange={(value) => { const key = value as SortKey; change(i, { key, dir: sortNames[key].usual }); }} options={keys.filter((key) => key === s.key || unused.includes(key)).map((key) => ({ value: key, label: sortNames[key].label }))} className="w-40" />
              <Picker label={`Order for ${sortNames[s.key].label}`} value={s.dir} onChange={(value) => change(i, { key: s.key, dir: value as Sort["dir"] })} options={(["asc", "desc"] as const).map((dir) => ({ value: dir, label: sortNames[s.key][dir] }))} className="w-44" />
              {sorts.length > 1 && <button type="button" aria-label={`Remove ${sortNames[s.key].label}`} onClick={() => apply(sorts.filter((_, n) => n !== i))} className="min-h-10 cursor-pointer px-1 underline underline-offset-4">Remove</button>}
            </li>
          ))}
        </ol>
        {sorts.length < MAX_SORTS && (
          <button type="button" onClick={() => apply([...sorts, { key: unused[0], dir: sortNames[unused[0]].usual }])} className="min-h-10 cursor-pointer justify-self-start underline underline-offset-4">Add another</button>
        )}
      </div>
    </details>
  );
}
