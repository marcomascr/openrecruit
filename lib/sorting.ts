/** What the list can be sorted by, with a plain name for each direction. `usual` is the way round people most often want. */
export const sortNames = {
  applied: { label: "Date applied", asc: "Oldest first", desc: "Newest first", usual: "desc" },
  availability: { label: "Availability", asc: "Available first", desc: "Unavailable first", usual: "asc" },
  license: { label: "State license", asc: "Unlicensed first", desc: "Licensed first", usual: "desc" },
  experience: { label: "Experience", asc: "Least first", desc: "Most first", usual: "desc" },
  match: { label: "Keywords matched", asc: "Fewest first", desc: "Most first", usual: "desc" },
  distance: { label: "Distance", asc: "Nearest first", desc: "Farthest first", usual: "asc" },
  lastCall: { label: "Last call", asc: "Longest ago first", desc: "Most recent first", usual: "asc" },
  nextCall: { label: "Next call", asc: "Soonest first", desc: "Latest first", usual: "asc" },
  status: { label: "Status", asc: "Earliest stage first", desc: "Latest stage first", usual: "asc" },
  name: { label: "Name", asc: "A to Z", desc: "Z to A", usual: "asc" },
  state: { label: "State", asc: "A to Z", desc: "Z to A", usual: "asc" },
  city: { label: "City", asc: "A to Z", desc: "Z to A", usual: "asc" },
} as const satisfies Record<string, { label: string; asc: string; desc: string; usual: "asc" | "desc" }>;

export type SortKey = keyof typeof sortNames;
/** Each one settles ties left by the one before. */
export type Sort = { key: SortKey; dir: "asc" | "desc" };
export const MAX_SORTS = 3;

export const isSortKey = (key: string): key is SortKey => Object.hasOwn(sortNames, key);
export const sameSorts = (a: Sort[], b: Sort[]) => a.length === b.length && a.every((s, i) => s.key === b[i].key && s.dir === b[i].dir);

/** The filters that make more ways to sort possible. */
export type SortContext = { near: string | null; keywords: string[]; match: "all" | "any" };
/** When everyone listed has every keyword, there is nothing to rank. */
const ranked = (c: SortContext) => c.match === "any" && c.keywords.length > 1;
export const canSort = (key: SortKey, c: SortContext) => (key === "distance" ? c.near !== null : key !== "match" || ranked(c));

/** Best match first when looking for any of several keywords, then nearest to a ZIP code, or newest. */
export const defaultSorts = (c: SortContext): Sort[] => [
  ...(ranked(c) ? [{ key: "match", dir: "desc" } as const] : []),
  c.near ? { key: "distance", dir: "asc" } : { key: "applied", dir: "desc" },
];

/** Keeps a chosen order when the filters change, as far as it still makes sense. */
export function resort(sorts: Sort[], before: SortContext, after: SortContext) {
  if (sameSorts(sorts, defaultSorts(before))) return defaultSorts(after);
  const kept = sorts.filter((s) => canSort(s.key, after));
  return kept.length ? kept : defaultSorts(after);
}

const of = (...keys: SortKey[]): Sort[] => keys.map((key) => ({ key, dir: sortNames[key].usual }));
export const presets = (c: SortContext): { name: string; sorts: Sort[] }[] => [
  ...(ranked(c) ? [{ name: "Best match", sorts: defaultSorts(c) }] : []),
  ...(c.near ? [{ name: "Nearest", sorts: of("distance") }] : []),
  { name: "Newest", sorts: of("applied") },
  { name: "Ready to work", sorts: of("availability", "license", "experience") },
  { name: "Most experienced", sorts: of("experience", "license") },
  { name: "Needs a call", sorts: of("lastCall", "status", "applied") },
];
