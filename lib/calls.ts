import "server-only";
import type { D1Database } from "@cloudflare/workers-types";

/** `text` is copied from the resume they sent, never from the AI. */
export type Finding = { text: string; sources: { text: string }[] };
export type Findings = { items: Finding[]; checks: Finding[]; notes: string; madeAt: string; /** When the resume file it was made from was uploaded. */ file: string };
export type Resume = { body: string; findings: Findings; updatedAt: string; approvedAt: string | null; approvedBy: string | null };
/** A reminder is only a day to think of someone again, not a call they expect. */
export type ScheduledCall = { id: number; kind: "call" | "reminder"; at: string; note: string | null; admin: string };

/** The clean resume and the calls to come. */
export async function getRecord(db: D1Database, email: string) {
  const [resumes, scheduled] = await db.batch([
    db.prepare("SELECT * FROM resumes WHERE email = ?").bind(email),
    db.prepare("SELECT id, kind, at, note, admin FROM scheduled_calls WHERE email = ? AND done_at IS NULL ORDER BY at").bind(email),
  ]);
  const resume = (resumes.results as { body: string; findings: string; updated_at: string; approved_at: string | null; approved_by: string | null }[])[0];
  return {
    resume: resume
      ? ({ body: resume.body, findings: JSON.parse(resume.findings), updatedAt: resume.updated_at, approvedAt: resume.approved_at, approvedBy: resume.approved_by } satisfies Resume)
      : null,
    scheduled: scheduled.results as ScheduledCall[],
  };
}

export async function upcomingCalls(db: D1Database) {
  const { results } = await db
    .prepare(
      `SELECT s.id, s.kind, s.at, s.note, s.admin, a.id AS applicant, a.name, a.phone
       FROM scheduled_calls s JOIN applications a ON a.id = (SELECT max(id) FROM applications WHERE email = s.email)
       WHERE s.done_at IS NULL ORDER BY s.at LIMIT 200`,
    )
    .all<ScheduledCall & { applicant: number; name: string; phone: string }>();
  return results;
}
