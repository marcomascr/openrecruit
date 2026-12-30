"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { formatPlace, languageNames, statuses, type Place, type Status } from "@/lib/application";
import { DEFAULT_DISTANCE, distances, parseFilters, periods, toQuery, type Filters } from "@/lib/filters";
import type { KeywordCount } from "@/lib/keywords";
import { licensing, type StateCode } from "@/lib/licensing";
import { resort } from "@/lib/sorting";
import { heardNames } from "@/lib/source";
import { Picker, type Option } from "./Picker";

type Panel = Omit<Filters, "sorts" | "view" | "page">;
type Props = { filters: Filters; statusCounts: Partial<Record<Status, number>>; stateCounts: Record<string, number>; nearPlace: Place | null; linkSources: string[]; keywordCounts: KeywordCount[] };

const empty: Panel = { q: "", states: [], license: null, language: null, years: 0, near: null, within: DEFAULT_DISTANCE, since: null, source: null, availability: null, status: null, keywords: [], match: "all" };
const allStates = (Object.keys(licensing) as StateCode[]).sort((a, b) => licensing[a].name.localeCompare(licensing[b].name));
const field = "min-h-9 min-w-0 rounded-none border bg-white px-2.5 text-base transition-colors placeholder:font-normal placeholder:text-muted hover:border-black sm:text-[0.8125rem]";
const tone = (on: unknown) => (on ? "border-black font-medium" : "border-[#767676]");

const panelOf = ({ sorts: _sorts, view: _view, page: _page, ...panel }: Filters): Panel => panel;
const count = (n = 0) => n.toLocaleString("en-US");
const named = (names: Record<string, string>, prefix = "", group?: string): Option[] => Object.entries(names).map(([value, label]) => ({ value: prefix + value, label, group }));

/** Every change goes straight into the address bar, so any view can be bookmarked or shared. */
export function FilterBar({ filters, statusCounts, stateCounts, nearPlace, linkSources, keywordCounts }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [panel, setPanel] = useState(() => panelOf(filters));
  // What is in the box, which only becomes a filter once it is a whole ZIP code.
  const [nearText, setNearText] = useState(filters.near ?? "");
  /** On phones, most filters are folded away until asked for. */
  const [shown, setShown] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Something else, such as the map, can change the filters too. Our own changes coming back are ignored, because more may have been typed since.
  const arrived = JSON.stringify(panelOf(filters));
  const [seen, setSeen] = useState(arrived);
  const [sent, setSent] = useState(arrived);
  if (arrived !== seen) {
    setSeen(arrived);
    if (arrived !== sent) {
      setSent(arrived);
      setPanel(panelOf(filters));
      setNearText(filters.near ?? "");
    }
  }

  function update(change: Partial<Panel>, delay = 0) {
    const next = { ...panel, ...change };
    setPanel(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      // Sorting and the view live outside this bar, so they come from the current address.
      const current = parseFilters(new URLSearchParams(window.location.search));
      const query = toQuery({ ...current, ...next, sorts: resort(current.sorts, current, next), page: 1 });
      setSent(JSON.stringify(panelOf(parseFilters(new URLSearchParams(query)))));
      startTransition(() => router.replace(query ? `/admin?${query}` : "/admin", { scroll: false }));
    }, delay);
  }

  // Includes the chosen link even when it isn’t one of the common ones.
  const chosenLink = panel.source?.startsWith("link:") ? panel.source.slice(5) : null;
  const links = chosenLink && !linkSources.includes(chosenLink) ? [chosenLink, ...linkSources] : linkSources;
  const folded = [panel.states.length, panel.license, panel.language, panel.years, panel.near, panel.since, panel.source, panel.availability, panel.keywords.length].filter(Boolean).length;
  const yearSteps = [...new Set([1, 3, 5, 10, 20, typeof panel.years === "number" ? panel.years : 0])].filter(Boolean).sort((a, b) => a - b);
  const isKeyword = (word: string) => panel.keywords.some((k) => k.toLowerCase() === word.toLowerCase());
  // Chosen ones come first, even any that nobody has.
  const words = [...panel.keywords.map((word) => ({ word, n: keywordCounts.find((k) => k.word.toLowerCase() === word.toLowerCase())?.n ?? 0 })), ...keywordCounts.filter((k) => !isKeyword(k.word))];
  // States with candidates come first.
  const states = [true, false].flatMap((some) => allStates.filter((code) => !stateCounts[code] !== some).map((code): Option => ({ value: code, label: licensing[code].name, detail: some ? count(stateCounts[code]) : undefined, group: some ? "With candidates" : "No candidates" })));

  return (
    <form role="search" aria-label="Filter candidates" onSubmit={(e) => { e.preventDefault(); update({}); }} className="flex shrink-0 flex-wrap items-center gap-2 px-4 pt-3 text-[0.8125rem] sm:px-6">
      <input type="search" id="filter-q" aria-label="Search" value={panel.q} onChange={(e) => update({ q: e.target.value }, 300)} placeholder="Name, phone, resume" className={`${field} ${tone(panel.q)} w-full appearance-none sm:w-56`} />
      <Picker
        id="filter-status"
        label="Status"
        empty={`All statuses ${count(Object.values(statusCounts).reduce((a, b) => a + b, 0))}`}
        value={panel.status ?? ""}
        onChange={(value) => update({ status: (value || null) as Panel["status"] })}
        options={[{ value: "", label: "All statuses", detail: count(Object.values(statusCounts).reduce((a, b) => a + b, 0)) }, ...named(statuses).map((o) => ({ ...o, detail: count(statusCounts[o.value as Status]) }))]}
        className="max-lg:grow"
      />
      <button type="button" aria-expanded={shown} aria-controls="filter-more" onClick={() => setShown(!shown)} className="min-h-9 cursor-pointer border border-black px-3 font-medium lg:hidden">
        Filters{folded ? ` (${folded})` : ""}
      </button>

      <div id="filter-more" className={`${shown ? "grid" : "hidden"} w-full grid-cols-2 gap-2 sm:grid-cols-3 lg:contents`}>
        <input
          id="filter-near"
          aria-label="Near ZIP code"
          inputMode="numeric"
          autoComplete="off"
          maxLength={5}
          placeholder="Near ZIP code"
          value={nearText}
          onChange={(e) => {
            const text = e.target.value.replace(/\D/g, "");
            setNearText(text);
            const near = text.length === 5 ? text : null;
            if (near !== panel.near) update({ near });
          }}
          aria-describedby="filter-near-place"
          className={`${field} ${tone(panel.near)} tabular-nums lg:w-28`}
        />
        {panel.near && <Picker id="filter-within" label="Distance" value={String(panel.within)} onChange={(value) => update({ within: Number(value) })} options={distances.map((d) => ({ value: String(d), label: `Within ${d} miles` }))} />}
        <Picker
          id="filter-state"
          label="State"
          empty="State"
          value={panel.states}
          onChange={(value) => {
            const code = value as StateCode;
            update({ states: !value ? [] : panel.states.includes(code) ? panel.states.filter((s) => s !== code) : [...panel.states, code] });
          }}
          options={[{ value: "", label: "Any state" }, ...states]}
        />
        <Picker
          id="filter-keywords"
          label="Keywords"
          empty="Keywords"
          value={panel.keywords}
          onChange={(value) => update({ keywords: !value ? [] : isKeyword(value) ? panel.keywords.filter((k) => k !== value) : [...panel.keywords, value] })}
          options={[{ value: "", label: words.length ? "Any keywords" : "No keywords yet" }, ...words.map(({ word, n }) => ({ value: word, label: word, detail: count(n) }))]}
        />
        {panel.keywords.length > 1 && <Picker id="filter-match" label="Keywords needed" value={panel.match} onChange={(value) => update({ match: value as Panel["match"] })} options={[{ value: "all", label: "Has all" }, { value: "any", label: "Has any" }]} />}
        <Picker id="filter-license" label="State license" empty="License" value={panel.license ?? ""} onChange={(value) => update({ license: (value || null) as Panel["license"] })} options={[{ value: "", label: "Any" }, { value: "yes", label: "Licensed" }, { value: "no", label: "Unlicensed" }, { value: "unknown", label: "Unknown" }]} />
        <Picker id="filter-availability" label="Availability" empty="Availability" value={panel.availability ?? ""} onChange={(value) => update({ availability: (value || null) as Panel["availability"] })} options={[{ value: "", label: "Any" }, { value: "available", label: "Available" }, { value: "unavailable", label: "Unavailable" }]} />
        <Picker
          id="filter-years"
          label="Experience"
          empty="Experience"
          value={panel.years ? String(panel.years) : ""}
          onChange={(value) => update({ years: value === "none" || value === "unknown" ? value : Number(value) })}
          options={[{ value: "", label: "Any" }, { value: "none", label: "0 years" }, ...yearSteps.map((n) => ({ value: String(n), label: `${n}+ years` })), { value: "unknown", label: "Not asked" }]}
        />
        <Picker id="filter-language" label="Language" empty="Language" value={panel.language ?? ""} onChange={(value) => update({ language: (value || null) as Panel["language"] })} options={[{ value: "", label: "Any" }, ...named(languageNames)]} />
        <Picker id="filter-since" label="Applied" empty="Applied" value={panel.since ?? ""} onChange={(value) => update({ since: (value || null) as Panel["since"] })} options={[{ value: "", label: "Any time" }, ...named(periods)]} />
        <Picker
          id="filter-source"
          label="Source"
          empty="Source"
          value={panel.source ?? ""}
          onChange={(value) => update({ source: value || null })}
          options={[{ value: "", label: "Any" }, ...named(heardNames, "heard:", "What they told us"), ...links.map((name) => ({ value: `link:${name}`, label: name, group: "Link they arrived by" }))]}
          className="lg:max-w-44"
        />
      </div>

      {(folded > 0 || panel.q || panel.status) && <button type="button" onClick={() => { setNearText(""); update(empty); }} className="min-h-9 cursor-pointer px-1 underline underline-offset-4">Clear filters</button>}
      <span id="filter-near-place" aria-live="polite" className="text-muted empty:hidden">
        {!panel.near
          ? nearText && "Enter all 5 digits of the ZIP code."
          : panel.near === filters.near && (nearPlace ? `Near ${formatPlace(nearPlace)}` : "We don’t have this ZIP code. Try one next to it.")}
      </span>
      <span role="status" className="text-muted empty:hidden">{pending ? "Updating…" : ""}</span>
    </form>
  );
}
