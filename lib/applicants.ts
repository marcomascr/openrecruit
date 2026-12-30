import "server-only";
import type { D1Database } from "@cloudflare/workers-types";
import { availabilityNames, formatPlace, summarize, type Application, type Languages, type Status } from "./application";
import type { Availability } from "./calls";
import { AVAILABILITY, filterSql, LAST_CALL, orderSql, PAGE_SIZE, type Filters } from "./filters";
import { forgetInterview } from "./interviews";
import type { StateCode } from "./licensing";
import type { Heard, Source } from "./source";
import { zipPoint, zipsWithin } from "./zip-distance";

export type Applicant = Application & Source & { id: number; status: Status; createdAt: string; updatedAt: string | null };
/** `availability` and `lastCall` come from their calls. Null means we don’t know, or haven’t called. */
export type ListedApplicant = Applicant & { miles: number | null; availability: Availability["status"] | null; lastCall: string | null; keywords: string[]; /** When they reached their current status. */ statusSince: string; /** The last note or status change by an admin. */ lastTouched: string | null };
export type MapPlace = { zip: string; name: string; lat: number; lon: number; people: { id: number; name: string; detail: string }[] };
export type Activity = { id: number; created_at: string; admin: string | null; kind: "note" | "status" | "edit"; body: string };

type Row = {
  id: number;
  created_at: string;
  updated_at: string | null;
  name: string;
  email: string;
  phone: string;
  zip: string | null;
  city: string | null;
  state: StateCode;
  languages: Languages | null;
  licensed: number;
  license_known: number;
  license_number: string | null;
  years_experience: number;
  experience_asked: number;
  heard_from: Heard | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  status: Status;
};

const toApplicant = (r: Row): Applicant => ({
  id: r.id,
  name: r.name,
  email: r.email,
  phone: r.phone,
  zip: r.zip,
  city: r.city,
  state: r.state,
  languages: r.languages,
  licensed: r.license_known ? r.licensed === 1 : null,
  licenseNumber: r.license_number,
  yearsExperience: r.licensed || r.experience_asked ? r.years_experience : null,
  heardFrom: r.heard_from,
  utmSource: r.utm_source,
  utmMedium: r.utm_medium,
  utmCampaign: r.utm_campaign,
  status: r.status,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

type ListedRow = Row & { availability: Availability["status"] | null; last_call: string | null; keywords: string; status_since: string | null; last_touched: string | null };
const LISTED = `*, ${AVAILABILITY} AS availability, ${LAST_CALL} AS last_call,
  (SELECT json_group_array(word) FROM (SELECT word FROM keywords WHERE email = applications.email AND removed = 0 ORDER BY word)) AS keywords,
  (SELECT max(created_at) FROM activity WHERE email = applications.email AND kind = 'status') AS status_since,
  (SELECT max(created_at) FROM activity WHERE email = applications.email AND admin IS NOT NULL AND kind IN ('note', 'status')) AS last_touched`;
const toListed = (r: ListedRow, milesTo: (a: Applicant) => number | null): ListedApplicant => {
  const a = toApplicant(r);
  return { ...a, miles: milesTo(a), availability: r.availability, lastCall: r.last_call, keywords: JSON.parse(r.keywords), statusSince: [r.created_at, r.status_since ?? ""].sort()[1], lastTouched: r.last_touched };
};

/** One row per person: their newest application. */
const CURRENT = "id IN (SELECT max(id) FROM applications GROUP BY email)";

export async function currentByEmail(db: D1Database, email: string) {
  const row = await db.prepare("SELECT * FROM applications WHERE email = ? ORDER BY id DESC LIMIT 1").bind(email).first<Row>();
  return row && toApplicant(row);
}

/** Applicants without a ZIP code can't be placed, so they never match a distance. */
function nearby(filters: Filters) {
  const miles = (filters.near && zipsWithin(filters.near, filters.within)) || new Map<string, number>();
  return { zips: JSON.stringify([...miles.keys()]), milesTo: (a: Applicant) => (a.zip ? (miles.get(a.zip) ?? null) : null) };
}

export async function listApplicants(db: D1Database, filters: Filters) {
  const { zips, milesTo } = nearby(filters);
  const all = filterSql(filters, zips);
  const order = orderSql(filters, zips);
  // Each set of counts ignores its own filter, so it shows what choosing another option would give.
  const forStates = filterSql({ ...filters, states: [] }, zips);
  const forStatuses = filterSql({ ...filters, status: null }, zips);

  const [rows, total, states, byStatus, linkSources] = await db.batch([
    db
      .prepare(`SELECT ${LISTED} FROM applications WHERE ${CURRENT} AND ${all.sql} ORDER BY ${order.sql} LIMIT ${PAGE_SIZE} OFFSET ?`)
      .bind(...all.values, ...order.values, (filters.page - 1) * PAGE_SIZE),
    db.prepare(`SELECT count(*) AS n FROM applications WHERE ${CURRENT} AND ${all.sql}`).bind(...all.values),
    db.prepare(`SELECT state AS key, count(*) AS n FROM applications WHERE ${CURRENT} AND ${forStates.sql} GROUP BY state`).bind(...forStates.values),
    db.prepare(`SELECT status AS key, count(*) AS n FROM applications WHERE ${CURRENT} AND ${forStatuses.sql} GROUP BY status`).bind(...forStatuses.values),
    db.prepare(`SELECT min(utm_source) AS name FROM applications WHERE ${CURRENT} AND utm_source IS NOT NULL GROUP BY utm_source COLLATE NOCASE ORDER BY count(*) DESC LIMIT 50`),
  ]);
  const counts = (result: typeof states) => Object.fromEntries((result.results as { key: string; n: number }[]).map((r) => [r.key, r.n]));
  return {
    applicants: (rows.results as ListedRow[]).map((r) => toListed(r, milesTo)),
    total: (total.results as { n: number }[])[0].n,
    stateCounts: counts(states),
    statusCounts: counts(byStatus),
    /** The most common link labels, for the source filter. */
    linkSources: (linkSources.results as { name: string }[]).map((r) => r.name),
  };
}

export async function exportApplicants(db: D1Database, filters: Filters) {
  const { zips, milesTo } = nearby(filters);
  const { sql, values } = filterSql(filters, zips);
  const order = orderSql(filters, zips);
  const { results } = await db.prepare(`SELECT ${LISTED} FROM applications WHERE ${CURRENT} AND ${sql} ORDER BY ${order.sql}`).bind(...values, ...order.values).all<ListedRow>();
  return results.map((r) => toListed(r, milesTo));
}

/** Everyone who matches, not just one page, grouped by ZIP code. */
export async function mapApplicants(db: D1Database, filters: Filters) {
  const places = new Map<string, MapPlace>();
  let missing = 0;
  for (const a of await exportApplicants(db, filters)) {
    const point = a.zip && zipPoint(a.zip);
    if (!a.zip || !point) {
      missing++;
      continue;
    }
    const place = places.get(a.zip) ?? { zip: a.zip, name: formatPlace(a), ...point, people: [] };
    place.people.push({ id: a.id, name: a.name, detail: [summarize(a), a.availability && availabilityNames[a.availability].toLowerCase()].filter(Boolean).join(", ").replace(/^./, (c) => c.toUpperCase()) });
    places.set(a.zip, place);
  }
  return { places: [...places.values()], missing };
}

/** Saves a new application and returns its id. */
export async function addApplication(db: D1Database, a: Application, s: Source) {
  const { meta } = await db
    .prepare(
      `INSERT INTO applications (name, email, phone, zip, city, state, languages, licensed, license_known, license_number, years_experience, experience_asked, heard_from, utm_source, utm_medium, utm_campaign)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(a.name, a.email, a.phone, a.zip, a.city, a.state, a.languages, ...license(a), a.licenseNumber, ...experience(a), s.heardFrom, s.utmSource, s.utmMedium, s.utmCampaign)
    .run();
  return meta.last_row_id;
}

/** Values for licensed and license_known. */
const license = (a: Application) => [a.licensed ? 1 : 0, a.licensed === null ? 0 : 1];

/** Values for years_experience and experience_asked. */
const experience = (a: Application) => [a.yearsExperience ?? 0, a.yearsExperience === null ? 0 : 1];

/** Everything about the person who sent application `id`. The first application is the current one. */
export async function getApplicant(db: D1Database, id: number) {
  const [applications, activity] = await db.batch([
    db.prepare("SELECT * FROM applications WHERE email = (SELECT email FROM applications WHERE id = ?) ORDER BY id DESC").bind(id),
    db.prepare("SELECT id, created_at, admin, kind, body FROM activity WHERE email = (SELECT email FROM applications WHERE id = ?) ORDER BY id DESC").bind(id),
  ]);
  const [current, ...earlier] = (applications.results as Row[]).map(toApplicant);
  return current ? { current, earlier, activity: activity.results as Activity[] } : null;
}

/** Statements that save an edit and record it. `admin` is null when the applicant made the change. */
export function updateStatements(db: D1Database, id: number, a: Application, admin: string | null, changes: string) {
  return [
    db
      .prepare(
        `UPDATE applications
         SET name = ?, phone = ?, zip = ?, city = ?, state = ?, languages = ?, licensed = ?, license_known = ?, license_number = ?, years_experience = ?, experience_asked = ?,
             updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
         WHERE id = ?`,
      )
      .bind(a.name, a.phone, a.zip, a.city, a.state, a.languages, ...license(a), a.licenseNumber, ...experience(a), id),
    db.prepare("INSERT INTO activity (email, admin, kind, body) SELECT email, ?, 'edit', ? FROM applications WHERE id = ?").bind(admin, changes, id),
  ];
}

export async function setStatus(db: D1Database, ids: number[], status: Status, admin: string) {
  const list = JSON.stringify(ids);
  const target = "id IN (SELECT value FROM json_each(?)) AND status <> ?";
  await db.batch([
    db.prepare(`INSERT INTO activity (email, admin, kind, body) SELECT email, ?, 'status', status || '>' || ? FROM applications WHERE ${target}`).bind(admin, status, list, status),
    db.prepare(`UPDATE applications SET status = ? WHERE ${target}`).bind(status, list, status),
  ]);
}

/** Every table that holds something about a person, by email. Applications go last, because ids are looked up there. */
const PERSON_TABLES = ["activity", "calls", "resumes", "scheduled_calls", "resume_files", "keywords", "orientation", "placements", "applications"];

/** Deletes everything held about each person, including earlier applications, calls, and notes. */
export async function deleteApplicants(env: CloudflareEnv, ids: number[]) {
  const db = env.DB;
  const emails = "email IN (SELECT email FROM applications WHERE id IN (SELECT value FROM json_each(?)))";
  await deleteFiles(env, emails, JSON.stringify(ids));
  const { results } = await db.prepare("SELECT DISTINCT email FROM applications WHERE id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(ids)).all<{ email: string }>();
  await Promise.all(results.map((r) => forgetInterview(env, r.email)));
  await db.batch(PERSON_TABLES.map((table) => db.prepare(`DELETE FROM ${table} WHERE ${emails}`).bind(JSON.stringify(ids))));
}

/** Goes first, so if it fails the record is still there to try again. */
async function deleteFiles({ DB, RESUMES }: CloudflareEnv, where: string, value: string) {
  const { results } = await DB.prepare(`SELECT key FROM resume_files WHERE ${where}`).bind(value).all<{ key: string }>();
  if (results.length) await RESUMES.delete(results.map((r) => r.key));
}

export async function deletePerson(env: CloudflareEnv, email: string) {
  const db = env.DB;
  await deleteFiles(env, "email = ?", email);
  await forgetInterview(env, email);
  await db.batch(PERSON_TABLES.map((table) => db.prepare(`DELETE FROM ${table} WHERE email = ?`).bind(email)));
}

/** Statements that move a whole record to a corrected address. */
export const moveStatements = (db: D1Database, from: string, to: string) =>
  PERSON_TABLES.map((table) => db.prepare(`UPDATE ${table} SET email = ? WHERE email = ?`).bind(to, from));

export type Updates = {
  /** Highest application id, sent back as `after` on the next check. */
  latest: number;
  /** Differs whenever someone applies or a record's status, details, or notes change. */
  version: string;
  arrivals: { id: number; name: string; place: string; detail: string }[];
};

/** What has happened since application `after`. Reads only a few rows, because open dashboards ask every few seconds. */
export async function getUpdates(db: D1Database, after: number | null): Promise<Updates> {
  const newest = (table: "applications" | "activity") => db.prepare(`SELECT id, created_at FROM ${table} ORDER BY id DESC LIMIT 1`);
  const [application, activity, arrivals] = await db.batch([
    newest("applications"),
    newest("activity"),
    db.prepare("SELECT * FROM applications WHERE id > ? ORDER BY id DESC LIMIT 20").bind(after ?? Number.MAX_SAFE_INTEGER),
  ]);
  const last = [application, activity].map((r) => (r.results as { id: number; created_at: string }[])[0]);
  return {
    latest: last[0]?.id ?? 0,
    // Includes the time, because deleting the newest record frees its id for the next one.
    version: last.map((r) => (r ? `${r.id}@${r.created_at}` : "0")).join(" "),
    arrivals: (arrivals.results as Row[]).map(toApplicant).map((a) => ({
      id: a.id,
      name: a.name,
      place: formatPlace(a),
      detail: summarize(a),
    })),
  };
}
