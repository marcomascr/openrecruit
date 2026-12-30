import "server-only";
import type { D1Database } from "@cloudflare/workers-types";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { readySections, sectionIds, type SectionId } from "@/content/orientation/types";
import { cookieOptions, randomToken } from "./auth";
import { phoneKey } from "./contact";
import { PLAIN_PHONE } from "./filters";
import { orientationOpen } from "./flags";
import { sha256 } from "./session";
import type { Locale } from "./text";

/** Every orientation page and action calls this first. */
export function requireOrientation() {
  if (!orientationOpen) notFound();
}

/** Section id to the time it was completed. */
export type Progress = Partial<Record<SectionId, string>>;

const DEVICE_COOKIE = "day_one";
const DEVICE_TTL = 180 * 24 * 60 * 60;
/** Remembers a language someone picked. Set in the browser. */
export const LANGUAGE_COOKIE = "day_one_language";

/** Keeps only real sections that are written. Times come from the server, never from the browser. */
export const cleanSections = (value: unknown): SectionId[] => (Array.isArray(value) ? readySections.filter((id) => value.includes(id)) : []);

/** Adds sections to a row. A section keeps the time it was first completed. */
const ADD_SECTIONS = "json_patch(?, sections)";
const stamped = (ids: SectionId[]) => {
  const now = new Date().toISOString();
  return JSON.stringify(Object.fromEntries(ids.map((id) => [id, now])));
};
const TOUCH = "updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')";

const deviceHash = async () => {
  const token = (await cookies()).get(DEVICE_COOKIE)?.value;
  return token ? sha256(token) : null;
};

/** First and last name without accents or capitals, so "José A. Ruiz" and "jose ruiz" match. */
function nameKey(name: string) {
  const words = name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().match(/[\p{L}\p{N}'’-]+/gu) ?? [];
  return words.length > 1 ? `${words[0]} ${words[words.length - 1]}` : "";
}
const sameName = (a: string, b: string) => nameKey(a) !== "" && nameKey(a) === nameKey(b);

/** Saves what a signed-in applicant has completed. */
export async function saveToAccount(db: D1Database, person: { email: string; name: string }, locale: Locale, ids: SectionId[]) {
  await db
    .prepare(
      `INSERT INTO orientation (email, linked_by, language, sections) VALUES (?, 'account', ?, ?)
       ON CONFLICT (email) WHERE token_hash IS NULL DO UPDATE SET sections = json_patch(excluded.sections, sections), language = excluded.language, ${TOUCH}`,
    )
    .bind(person.email, locale, stamped(ids))
    .run();
  await claimDevice(db, person, "account");
}

/** Saves progress for someone who left their details on this device. Does nothing for everyone else. */
export async function saveToDevice(db: D1Database, locale: Locale, ids: SectionId[]) {
  const hash = await deviceHash();
  if (hash) await db.prepare(`UPDATE orientation SET sections = ${ADD_SECTIONS}, language = ?, ${TOUCH} WHERE token_hash = ?`).bind(stamped(ids), locale, hash).run();
}

/** Saves someone's details and progress, and marks this device as theirs. Returns the row, to link after the response. */
export async function saveContact(db: D1Database, contact: { name: string; phone: string; zip: string }, locale: Locale, ids: SectionId[]) {
  const token = randomToken();
  const hash = await sha256(token);
  // Always a new row. Reusing the last one would mix up two people who share a phone.
  const { meta } = await db
    .prepare("INSERT INTO orientation (token_hash, name, phone, zip, language, sections) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(hash, contact.name, contact.phone, contact.zip, locale, stamped(ids))
    .run();
  (await cookies()).set(DEVICE_COOKIE, token, cookieOptions("/", DEVICE_TTL));
  return meta.last_row_id;
}

/** Links a row to an applicant when the name and phone number point to exactly one. Never tell the visitor whether it did. */
export async function matchByPhone(db: D1Database, id: number, { name, phone }: { name: string; phone: string }) {
  const key = phoneKey(phone);
  const { results } = await db.prepare(`SELECT email, name FROM applications WHERE ${PLAIN_PHONE} IN (?, ?) ORDER BY id`).bind(key, `1${key}`).all<{ email: string; name: string }>();
  // Later rows replace earlier ones, so each person counts under their current name.
  const people = [...new Map(results.map((r) => [r.email, r.name]))].filter(([, theirs]) => sameName(theirs, name));
  if (people.length === 1) await db.prepare("UPDATE orientation SET email = ?, linked_by = 'phone' WHERE id = ? AND email IS NULL").bind(people[0][0], id).run();
}

/** Links this device's row to someone who signed in or applied on it, as long as the names agree. */
async function claimDevice(db: D1Database, person: { email: string; name: string }, how: "account" | "applied") {
  const hash = await deviceHash();
  if (!hash) return false;
  const row = await db.prepare("SELECT id, name, email, linked_by FROM orientation WHERE token_hash = ?").bind(hash).first<{ id: number; name: string; email: string | null; linked_by: string | null }>();
  if (!row || !sameName(row.name, person.name)) return false;
  if (row.linked_by === "account" || row.linked_by === "applied") return row.email === person.email;
  await db.prepare("UPDATE orientation SET email = ?, linked_by = ? WHERE id = ?").bind(person.email, how, row.id).run();
  return true;
}

/** Connects a new application to orientation progress: from this device first, then from any other with the same name and number. */
export async function linkApplication(db: D1Database, person: { email: string; name: string; phone: string }) {
  await claimDevice(db, person, "applied");
  const { results } = await db.prepare(`SELECT id, name FROM orientation WHERE email IS NULL AND ${PLAIN_PHONE} IN (?, ?)`).bind(phoneKey(person.phone), `1${phoneKey(person.phone)}`).all<{ id: number; name: string }>();
  for (const row of results) if (sameName(row.name, person.name)) await matchByPhone(db, row.id, { name: row.name, phone: person.phone });
}

export type Orientation = {
  sections: Progress;
  done: number;
  /** When the last section was completed. Null until all are. */
  completedAt: string | null;
  language: Locale;
  /** True when it was only matched by name and phone number, so it may be someone else. */
  unconfirmed: boolean;
};

/** Everything saved for an applicant, or null. Guesses are left out as soon as there is anything confirmed. */
export async function getOrientation(db: D1Database, email: string): Promise<Orientation | null> {
  const { results } = await db.prepare("SELECT linked_by, language, sections FROM orientation WHERE email = ? ORDER BY updated_at").bind(email).all<{ linked_by: string; language: Locale; sections: string }>();
  const confirmed = results.filter((r) => r.linked_by !== "phone");
  const rows = confirmed.length ? confirmed : results;
  if (!rows.length) return null;

  const sections: Progress = {};
  for (const row of rows)
    for (const [id, at] of Object.entries(JSON.parse(row.sections) as Record<string, string>)) {
      const known = sectionIds.find((s) => s === id);
      if (known && !(sections[known]! <= at)) sections[known] = at;
    }
  const times = Object.values(sections).sort();
  return { sections, done: times.length, completedAt: times.length === sectionIds.length ? times[times.length - 1] : null, language: rows[rows.length - 1].language, unconfirmed: !confirmed.length };
}
