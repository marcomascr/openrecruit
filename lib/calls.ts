import "server-only";
import type { D1Database } from "@cloudflare/workers-types";

export type Line = { speaker: "applicant" | "recruiter" | "unknown"; text: string };
/** `quote` is copied from the transcript, never from the AI. */
export type Availability = { status: "available" | "unavailable" | "unclear"; detail: string; quote: string };
export type Call = { id: string; startedAt: string; duration: number; lines: Line[]; availability: Availability | null };
/** `speaker` is "file" for words from the resume they sent. */
export type Source = { startedAt: string; speaker: Line["speaker"] | "file"; text: string };
export type Finding = { text: string; sources: Source[] };
export type Findings = { items: Finding[]; checks: Finding[]; notes: string; followUp: Finding | null; madeAt: string; callIds: string[]; /** When the resume file it was made from was uploaded. Missing when there was none. */ file?: string | null };
export type Resume = { body: string; findings: Findings; updatedAt: string; approvedAt: string | null; approvedBy: string | null };
/** A reminder is only a day to think of someone again, not a call they expect. */
export type ScheduledCall = { id: number; kind: "call" | "reminder"; at: string; note: string | null; admin: string };

export async function getCallRecord(db: D1Database, email: string) {
  const [calls, resumes, scheduled, sharing] = await db.batch([
    db.prepare("SELECT id, started_at, duration, lines, availability FROM calls WHERE email = ? ORDER BY started_at DESC").bind(email),
    db.prepare("SELECT * FROM resumes WHERE email = ?").bind(email),
    db.prepare("SELECT id, kind, at, note, admin FROM scheduled_calls WHERE email = ? AND done_at IS NULL ORDER BY at").bind(email),
    db.prepare("SELECT count(DISTINCT email) AS n FROM calls WHERE id IN (SELECT id FROM calls WHERE email = ?) AND email <> ?").bind(email, email),
  ]);
  const resume = (resumes.results as { body: string; findings: string; updated_at: string; approved_at: string | null; approved_by: string | null }[])[0];
  return {
    calls: (calls.results as { id: string; started_at: string; duration: number; lines: string; availability: string | null }[]).map(
      (c): Call => ({ id: c.id, startedAt: c.started_at, duration: c.duration, lines: JSON.parse(c.lines), availability: c.availability ? JSON.parse(c.availability) : null }),
    ),
    resume: resume
      ? ({ body: resume.body, findings: JSON.parse(resume.findings), updatedAt: resume.updated_at, approvedAt: resume.approved_at, approvedBy: resume.approved_by } satisfies Resume)
      : null,
    scheduled: scheduled.results as ScheduledCall[],
    /** Other applicants who use the same phone number, so the calls may not be with this person. */
    sharedWith: (sharing.results as { n: number }[])[0].n,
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
