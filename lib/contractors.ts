import "server-only";
import type { D1Database } from "@cloudflare/workers-types";
import { exportApplicants, type ListedApplicant } from "./applicants";
import type { Company, CompanyDetails, Need, NeedDetails, Stage } from "./contractor";
import { parseFilters } from "./filters";
import { byBestMatch, matchPerson, type Match } from "./matching";
import { milesBetween } from "./zip-distance";

export type ListedCompany = Company & { openNeeds: number; people: number };
export type CompanyNote = { id: number; admin: string; body: string; createdAt: string };
export type MatchedPerson = ListedApplicant & Match;

const COMPANY = "id, name, contact, phone, email, zip, city, state, work, stage, follow_up AS followUp, created_at AS createdAt";
const NEED = "id, company_id AS companyId, title, openings, zip, city, state, within, license, years, keywords, pay, starts, details, closed_at AS closedAt";
const toNeed = (row: unknown) => ({ ...(row as Need), keywords: JSON.parse((row as { keywords: string }).keywords) as string[] });

/** Soonest follow-up first, then clients, then the rest by name. */
export async function listCompanies(db: D1Database, search: string, stage: Stage | null) {
  const text = search.toLowerCase();
  const found = "(?1 = '' OR instr(lower(name || ' ' || coalesce(contact, '') || ' ' || coalesce(city, '') || ' ' || coalesce(work, '') || ' ' || coalesce(email, '') || ' ' || coalesce(phone, '')), ?1) > 0)";
  const [companies, counts] = await db.batch([
    db
      .prepare(
        `SELECT ${COMPANY}, (SELECT count(*) FROM needs n WHERE n.company_id = companies.id AND closed_at IS NULL) AS openNeeds,
           (SELECT coalesce(sum(openings), 0) FROM needs n WHERE n.company_id = companies.id AND closed_at IS NULL) AS people
         FROM companies WHERE ${found} AND (?2 IS NULL OR stage = ?2)
         ORDER BY follow_up IS NULL, follow_up, CASE stage WHEN 'client' THEN 0 WHEN 'talking' THEN 1 WHEN 'lead' THEN 2 ELSE 3 END, name LIMIT 500`,
      )
      .bind(text, stage),
    db.prepare(`SELECT stage, count(*) AS n FROM companies WHERE ${found} GROUP BY stage`).bind(text),
  ]);
  return { companies: companies.results as ListedCompany[], counts: Object.fromEntries((counts.results as { stage: Stage; n: number }[]).map((r) => [r.stage, r.n])) as Partial<Record<Stage, number>> };
}

export async function getCompany(db: D1Database, id: number) {
  const [company, needs, notes] = await db.batch([
    db.prepare(`SELECT ${COMPANY} FROM companies WHERE id = ?`).bind(id),
    db.prepare(`SELECT ${NEED} FROM needs WHERE company_id = ? ORDER BY closed_at IS NOT NULL, id DESC`).bind(id),
    db.prepare("SELECT id, admin, body, created_at AS createdAt FROM company_notes WHERE company_id = ? ORDER BY id DESC LIMIT 200").bind(id),
  ]);
  const [found] = company.results as Company[];
  return found ? { company: found, needs: needs.results.map(toNeed), notes: notes.results as CompanyNote[] } : null;
}

/** Every open need with its company, newest first. */
export async function listOpenNeeds(db: D1Database) {
  const { results } = await db
    .prepare(`SELECT ${NEED.split(", ").map((c) => `n.${c}`).join(", ")}, n.created_at AS createdAt, c.name AS companyName FROM needs n JOIN companies c ON c.id = n.company_id WHERE n.closed_at IS NULL ORDER BY n.id DESC LIMIT 100`)
    .all();
  return results.map(toNeed) as (Need & { createdAt: string; companyName: string })[];
}

/** Saves a company and returns its id, or null when another one has the same name. */
export async function saveCompany(db: D1Database, id: number | null, c: CompanyDetails) {
  const taken = await db.prepare("SELECT 1 FROM companies WHERE name = ? AND id IS NOT ?").bind(c.name, id).first();
  if (taken) return null;
  const values = [c.name, c.contact, c.phone, c.email, c.zip, c.city, c.state, c.work, c.stage, c.followUp];
  if (id) {
    await db.prepare("UPDATE companies SET name = ?, contact = ?, phone = ?, email = ?, zip = ?, city = ?, state = ?, work = ?, stage = ?, follow_up = ? WHERE id = ?").bind(...values, id).run();
    return id;
  }
  const { meta } = await db.prepare("INSERT INTO companies (name, contact, phone, email, zip, city, state, work, stage, follow_up) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(...values).run();
  return meta.last_row_id;
}

/** Saves a need and returns its id. Nothing is saved if the company was deleted meanwhile. */
export async function saveNeed(db: D1Database, companyId: number, id: number | null, n: NeedDetails) {
  const values = [n.title, n.openings, n.zip, n.city, n.state, n.within, n.license, n.years, JSON.stringify(n.keywords), n.pay, n.starts, n.details];
  if (id) {
    await db.prepare("UPDATE needs SET title = ?, openings = ?, zip = ?, city = ?, state = ?, within = ?, license = ?, years = ?, keywords = ?, pay = ?, starts = ?, details = ? WHERE id = ? AND company_id = ?").bind(...values, id, companyId).run();
    return id;
  }
  const { meta } = await db
    .prepare("INSERT INTO needs (title, openings, zip, city, state, within, license, years, keywords, pay, starts, details, company_id) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, id FROM companies WHERE id = ?")
    .bind(...values, companyId)
    .run();
  return meta.changes ? meta.last_row_id : null;
}

/** Everyone who could still be placed. */
export async function openCandidates(db: D1Database) {
  return (await exportApplicants(db, parseFilters(new URLSearchParams()))).filter((a) => a.status !== "placed" && a.status !== "closed");
}

/** The people worth looking at for a need, best first. */
export const matchesFor = (need: Need, people: ListedApplicant[]): MatchedPerson[] =>
  people
    .map((p) => {
      const miles = p.zip ? milesBetween(need.zip, p.zip) : null;
      return { ...p, miles, ...matchPerson(need, { ...p, miles }) };
    })
    .filter((p) => p.group)
    .sort(byBestMatch);
