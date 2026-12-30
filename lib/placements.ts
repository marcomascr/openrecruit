import "server-only";
import type { D1Database } from "@cloudflare/workers-types";
import { currentByEmail, getApplicant, setStatus } from "./applicants";
import { isPlacementStage, type PlacementStage } from "./contractor";

/** One person sent to one contractor. `need` is null when that need was deleted. */
export type Placement = {
  id: number; stage: PlacementStage; sentAt: string; updatedAt: string;
  need: number | null; job: string; company: number; companyName: string;
  person: number; name: string; phone: string;
};
export type PlacementResult = { ok: boolean; message: string };

/** `open` means nobody has decided yet. */
export async function listPlacements(db: D1Database, by: { email: string } | { company: number } | { need: number } | "open") {
  const [where, values] =
    by === "open" ? ["p.stage IN ('sent', 'interviewed')", []]
    : "email" in by ? ["p.email = ?", [by.email]]
    : "need" in by ? ["p.need_id = ?", [by.need]]
    : ["p.company_id = ?", [by.company]];
  const { results } = await db
    .prepare(
      `SELECT p.id, p.stage, p.created_at AS sentAt, p.updated_at AS updatedAt, p.need_id AS need, coalesce(n.title, p.job) AS job,
         c.id AS company, c.name AS companyName, a.id AS person, a.name, a.phone
       FROM placements p JOIN companies c ON c.id = p.company_id LEFT JOIN needs n ON n.id = p.need_id
         JOIN applications a ON a.id = (SELECT max(id) FROM applications WHERE email = p.email)
       WHERE ${where} ORDER BY p.stage IN ('hired', 'declined'), p.updated_at, p.id LIMIT 500`,
    )
    .bind(...values)
    .all<Placement>();
  return results;
}

/** Every need someone could still be sent to. */
export async function openNeeds(db: D1Database) {
  const { results } = await db
    .prepare("SELECT n.id, n.title, c.name AS company FROM needs n JOIN companies c ON c.id = n.company_id WHERE n.closed_at IS NULL ORDER BY c.name, n.id LIMIT 200")
    .all<{ id: number; title: string; company: string }>();
  return results;
}

const story: Record<PlacementStage, (company: string, job: string) => string> = {
  sent: (c, j) => `Sent to ${c} for ${j}.`,
  interviewed: (c, j) => `Interviewed with ${c} for ${j}.`,
  hired: (c, j) => `Hired by ${c} for ${j}.`,
  declined: (c, j) => `Turned down for ${j} at ${c}.`,
};

/** Being hired makes someone Placed. Taking that back makes them Qualified again, unless someone changed their status since. */
async function matchStatus(db: D1Database, email: string, wasHired: boolean, admin: string) {
  const person = await currentByEmail(db, email);
  if (!person) return;
  const hired = !!(await db.prepare("SELECT 1 FROM placements WHERE email = ? AND stage = 'hired' LIMIT 1").bind(email).first());
  if (hired && !wasHired) await setStatus(db, [person.id], "placed", admin);
  if (!hired && wasHired && person.status === "placed") await setStatus(db, [person.id], "qualified", admin);
}

const addNote = (db: D1Database, email: string, admin: string, body: string) => db.prepare("INSERT INTO activity (email, admin, kind, body) VALUES (?, ?, 'note', ?)").bind(email, admin, body);

/** Records that someone was sent, or what happened after. Nothing is sent to the contractor. */
export async function setPlacement(db: D1Database, personId: number, needId: number, stage: unknown, admin: string): Promise<PlacementResult> {
  if (!isPlacementStage(stage)) return { ok: false, message: "Choose what happened." };
  const [person, need] = await Promise.all([
    getApplicant(db, personId),
    db.prepare("SELECT n.id, n.title, c.id AS company, c.name FROM needs n JOIN companies c ON c.id = n.company_id WHERE n.id = ?").bind(needId).first<{ id: number; title: string; company: number; name: string }>(),
  ]);
  if (!person) return { ok: false, message: "This candidate no longer exists." };
  if (!need) return { ok: false, message: "This need no longer exists." };
  const { email } = person.current;
  const before = await db.prepare("SELECT stage FROM placements WHERE email = ? AND need_id = ?").bind(email, needId).first<{ stage: PlacementStage }>();
  if (before?.stage === stage) return { ok: true, message: "" };
  await db.batch([
    db
      .prepare(
        `INSERT INTO placements (email, company_id, need_id, job, stage, admin) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT (email, need_id) DO UPDATE SET stage = excluded.stage, updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')`,
      )
      .bind(email, need.company, need.id, need.title, stage, admin),
    addNote(db, email, admin, story[stage](need.name, need.title)),
  ]);
  await matchStatus(db, email, before?.stage === "hired", admin);
  return { ok: true, message: "" };
}

/** Changes one that is already there, even when its need was deleted. A null stage takes the record away. */
export async function changePlacement(db: D1Database, id: number, stage: unknown, admin: string): Promise<PlacementResult> {
  if (stage !== null && !isPlacementStage(stage)) return { ok: false, message: "Choose what happened." };
  const before = await db
    .prepare("SELECT p.email, p.stage, coalesce(n.title, p.job) AS job, c.name FROM placements p JOIN companies c ON c.id = p.company_id LEFT JOIN needs n ON n.id = p.need_id WHERE p.id = ?")
    .bind(id)
    .first<{ email: string; stage: PlacementStage; job: string; name: string }>();
  if (!before) return { ok: false, message: "This record no longer exists." };
  if (before.stage === stage) return { ok: true, message: "" };
  await db.batch([
    stage === null
      ? db.prepare("DELETE FROM placements WHERE id = ?").bind(id)
      : db.prepare("UPDATE placements SET stage = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE id = ?").bind(stage, id),
    addNote(db, before.email, admin, stage === null ? `Removed the record of ${before.job} at ${before.name}.` : story[stage](before.name, before.job)),
  ]);
  await matchStatus(db, before.email, before.stage === "hired", admin);
  return { ok: true, message: "" };
}
