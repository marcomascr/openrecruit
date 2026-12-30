import { isLanguage, isStatus, type Language, type Status } from "./application";
import { isStateCode, licensing, type StateCode } from "./licensing";
import { canSort, defaultSorts, isSortKey, MAX_SORTS, sameSorts, type Sort, type SortContext, type SortKey } from "./sorting";
import { cleanUtm, isHeard } from "./source";

export const PAGE_SIZE = 50;

/** People who applied before the form asked everyone. Their saved 0 is only a placeholder. */
const NOT_ASKED = "(licensed = 0 AND experience_asked = 0)";

/** What they said on the newest call where it came up, or NULL. */
export const AVAILABILITY = `(SELECT json_extract(c.availability, '$.status') FROM calls c
  WHERE c.email = applications.email AND json_extract(c.availability, '$.status') IN ('available', 'unavailable') ORDER BY c.started_at DESC LIMIT 1)`;
export const LAST_CALL = "(SELECT max(c.started_at) FROM calls c WHERE c.email = applications.email)";

/** How many of the chosen keywords they have. Takes the keywords as a JSON list. */
const MATCHED = "(SELECT count(*) FROM keywords k WHERE k.email = applications.email AND k.removed = 0 AND k.word IN (SELECT value FROM json_each(?)))";

const columns: Record<SortKey, string> = {
  applied: "created_at",
  name: "name COLLATE NOCASE",
  // By name, because Arkansas (AR) comes before Arizona (AZ) by code.
  state: `CASE state ${Object.entries(licensing).map(([code, { name }]) => `WHEN '${code}' THEN '${name}'`).join(" ")} END`,
  experience: `iif(${NOT_ASKED}, NULL, years_experience)`,
  // Only offered with `near`. The list of ZIP codes is already in order of distance.
  distance: "(SELECT key FROM json_each(?) WHERE value = zip)",
  match: MATCHED,
  city: "nullif(city, '') COLLATE NOCASE",
  license: "iif(license_known, licensed, NULL)",
  status: "CASE status WHEN 'new' THEN 0 WHEN 'contacted' THEN 1 WHEN 'qualified' THEN 2 WHEN 'placed' THEN 3 ELSE 4 END",
  // People we don't know about go between the two.
  availability: `CASE ${AVAILABILITY} WHEN 'available' THEN 0 WHEN 'unavailable' THEN 2 ELSE 1 END`,
  lastCall: LAST_CALL,
  nextCall: "(SELECT min(n.at) FROM scheduled_calls n WHERE n.email = applications.email AND n.done_at IS NULL AND n.kind = 'call')",
};

export const periods = { "7": "Last 7 days", "30": "Last 30 days", "90": "Last 90 days" } as const;

export const distances = [10, 25, 50, 100, 200] as const;
export const DEFAULT_DISTANCE = 25;

export const views = { list: "List", board: "Board", map: "Map" } as const;
export type View = keyof typeof views;

export const cleanKeyword = (text: string) => text.replace(/[\p{C}\s]+/gu, " ").replace(/^[\s,.;:#•-]+|[\s,.;:]+$/g, "").slice(0, 40).trim();

export type Filters = {
  q: string;
  states: StateCode[];
  license: "yes" | "no" | "unknown" | null;
  /** People who speak this language, including those who speak both. */
  language: Language | null;
  /** At least this many years, exactly none, or never asked. 0 means any. */
  years: number | "none" | "unknown";
  /** A ZIP code to look around, such as a job site. */
  near: string | null;
  /** Miles from `near`. */
  within: number;
  since: keyof typeof periods | null;
  /** "heard:" and one of the choices, or "link:" and a utm_source. */
  source: string | null;
  availability: "available" | "unavailable" | null;
  status: Status | null;
  keywords: string[];
  /** Whether they need all of the keywords, or any of them. */
  match: "all" | "any";
  sorts: Sort[];
  view: View;
  page: number;
};

/** SQL for a stored phone number with its punctuation removed. */
export const PLAIN_PHONE = ["' '", "'-'", "'('", "')'", "'.'", "'+'"].reduce((sql, c) => `replace(${sql}, ${c}, '')`, "phone");

/** Reads "experience.desc". Also the older form, with the direction in `dir`, so saved bookmarks still work. */
function parseSorts(params: URLSearchParams, context: SortContext) {
  const found: Sort[] = [];
  for (const value of params.getAll("sort")) {
    const [key, dir = params.get("dir")] = value.split(".");
    if (isSortKey(key) && canSort(key, context) && !found.some((s) => s.key === key)) found.push({ key, dir: dir === "asc" ? "asc" : "desc" });
  }
  return found.length ? found.slice(0, MAX_SORTS) : defaultSorts(context);
}

const splitSource = (value: string) => [value.slice(0, value.indexOf(":")), value.slice(value.indexOf(":") + 1)];

function parseSourceFilter(value: string) {
  const [kind, name] = splitSource(value);
  if (kind === "heard") return isHeard(name) ? value : null;
  const label = kind === "link" && cleanUtm(name);
  return label ? `link:${label}` : null;
}

/** Reads filters from the address bar, ignoring anything it doesn't recognize. */
export function parseFilters(params: URLSearchParams): Filters {
  const license = params.get("license");
  const language = params.get("language") ?? "";
  const since = params.get("since") ?? "";
  const status = params.get("status") ?? "";
  const near = /^\d{5}$/.test(params.get("near") ?? "") ? params.get("near") : null;
  const within = Number(params.get("within"));
  const years = params.get("years");
  const availability = params.get("availability");
  const view = params.get("view") ?? "";
  // The first spelling of each wins.
  const keywords = [...new Map(params.getAll("kw").map(cleanKeyword).filter(Boolean).reverse().map((k) => [k.toLowerCase(), k])).values()].reverse().slice(0, 30);
  const match = params.get("match") === "any" ? "any" : "all";
  const whole = (key: string, max: number) => Math.min(max, Math.max(0, Math.trunc(Number(params.get(key))) || 0));
  return {
    q: (params.get("q") ?? "").trim().slice(0, 100),
    states: [...new Set(params.getAll("state"))].filter(isStateCode),
    license: license === "yes" || license === "no" || license === "unknown" ? license : null,
    language: isLanguage(language) ? language : null,
    years: years === "none" || years === "unknown" ? years : whole("years", 60),
    near,
    within: distances.find((d) => d === within) ?? DEFAULT_DISTANCE,
    since: Object.hasOwn(periods, since) ? (since as keyof typeof periods) : null,
    source: parseSourceFilter(params.get("source") ?? ""),
    status: isStatus(status) ? status : null,
    availability: availability === "available" || availability === "unavailable" ? availability : null,
    keywords,
    match,
    sorts: parseSorts(params, { near, keywords, match }),
    view: Object.hasOwn(views, view) ? (view as View) : "list",
    page: whole("page", 100_000) || 1,
  };
}

/** The shortest query string for these filters. Defaults are left out. */
export function toQuery(f: Filters) {
  const params = new URLSearchParams();
  if (f.q) params.set("q", f.q);
  for (const state of f.states) params.append("state", state);
  if (f.license) params.set("license", f.license);
  if (f.language) params.set("language", f.language);
  if (f.years) params.set("years", String(f.years));
  if (f.near) {
    params.set("near", f.near);
    if (f.within !== DEFAULT_DISTANCE) params.set("within", String(f.within));
  }
  if (f.since) params.set("since", f.since);
  if (f.source) params.set("source", f.source);
  if (f.status) params.set("status", f.status);
  if (f.availability) params.set("availability", f.availability);
  for (const word of f.keywords) params.append("kw", word);
  if (f.keywords.length > 1 && f.match === "any") params.set("match", "any");
  if (!sameSorts(f.sorts, defaultSorts(f))) for (const { key, dir } of f.sorts) params.append("sort", `${key}.${dir}`);
  if (f.view !== "list") params.set("view", f.view);
  if (f.page > 1) params.set("page", String(f.page));
  return params.toString();
}

/** An ORDER BY and its values. Ties, such as two people in one ZIP code, go newest first. */
export const orderSql = ({ sorts, keywords }: Filters, zips: string) => ({
  sql: [
    // Blanks go last, except that someone never called has waited the longest.
    ...sorts.map(({ key, dir }) => `${columns[key]} ${dir} NULLS ${key === "lastCall" && dir === "asc" ? "FIRST" : "LAST"}`),
    `id ${sorts[sorts.length - 1].key === "applied" ? sorts[sorts.length - 1].dir : "desc"}`,
  ].join(", "),
  values: sorts.flatMap(({ key }) => (key === "distance" ? [zips] : key === "match" ? [JSON.stringify(keywords)] : [])),
});

/**
 * A WHERE condition and its values. Only fixed SQL goes into the text; input is always bound.
 * `zips` is a JSON list of the ZIP codes inside the chosen distance, nearest first.
 */
export function filterSql(f: Filters, zips: string) {
  const parts = ["1 = 1"];
  const values: (string | number)[] = [];
  if (f.q) {
    const text = f.q.toLowerCase();
    // instr, because D1 limits LIKE patterns to 50 bytes.
    const searched = ["lower(name)", "email", "lower(coalesce(license_number, ''))", "lower(coalesce(city, ''))"].map((c) => `instr(${c}, ?) > 0`);
    values.push(text, text, text, text);
    if (text.length > 2) {
      searched.push(
        "email IN (SELECT email FROM resume_files WHERE instr(lower(text), ?) > 0 UNION SELECT email FROM resumes WHERE instr(lower(body), ?) > 0 UNION SELECT email FROM keywords WHERE removed = 0 AND instr(lower(word), ?) > 0)",
      );
      values.push(text, text, text);
    }
    if (/^\d{3,5}$/.test(text)) {
      searched.push("instr(coalesce(zip, ''), ?) = 1"); // Starts with
      values.push(text);
    }
    const digits = text.replace(/\D/g, "");
    if (digits.length >= 3 && /^[\d\s().+-]+$/.test(text)) {
      searched.push(`instr(${PLAIN_PHONE}, ?) > 0`);
      values.push(digits);
    }
    parts.push(`(${searched.join(" OR ")})`);
  }
  if (f.states.length) {
    parts.push("state IN (SELECT value FROM json_each(?))");
    values.push(JSON.stringify(f.states));
  }
  if (f.license) parts.push(f.license === "unknown" ? "license_known = 0" : `license_known = 1 AND licensed = ${f.license === "yes" ? 1 : 0}`);
  if (f.language) {
    parts.push("instr(coalesce(languages, ''), ?) > 0");
    values.push(f.language);
  }
  if (f.years === "unknown") parts.push(NOT_ASKED);
  else if (f.years === "none") parts.push(`years_experience = 0 AND NOT ${NOT_ASKED}`);
  else if (f.years) {
    parts.push("years_experience >= ?");
    values.push(f.years);
  }
  if (f.near) {
    parts.push("zip IN (SELECT value FROM json_each(?))");
    values.push(zips);
  }
  if (f.since) {
    parts.push("created_at >= strftime('%Y-%m-%dT%H:%M:%SZ', 'now', ?)");
    values.push(`-${f.since} days`);
  }
  if (f.source) {
    const [kind, name] = splitSource(f.source);
    parts.push(kind === "heard" ? "heard_from = ?" : "utm_source = ? COLLATE NOCASE");
    values.push(name);
  }
  if (f.availability) {
    parts.push(`${AVAILABILITY} = ?`);
    values.push(f.availability);
  }
  if (f.keywords.length) {
    parts.push(`${MATCHED} >= ?`);
    values.push(JSON.stringify(f.keywords), f.match === "any" ? 1 : f.keywords.length);
  }
  if (f.status) {
    parts.push("status = ?");
    values.push(f.status);
  }
  return { sql: parts.join(" AND "), values };
}
