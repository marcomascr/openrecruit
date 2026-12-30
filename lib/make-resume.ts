import "server-only";
import type { Applicant } from "./applicants";
import { getCallRecord } from "./calls";
import { draftResume } from "./resume";

/**
 * Drafts a clean resume from everything we have: the file they sent and their calls. Returns false when there is
 * nothing to read. With `onlyFirst`, a resume that is already there stays, so nobody's edits are lost.
 */
export async function makeDraft(env: CloudflareEnv, applicant: Applicant, onlyFirst = false) {
  const { DB } = env;
  const [{ calls, resume }, file] = await Promise.all([
    getCallRecord(DB, applicant.email),
    DB.prepare("SELECT text, uploaded_at AS uploadedAt FROM resume_files WHERE email = ? AND text <> ''").bind(applicant.email).first<{ text: string; uploadedAt: string }>(),
  ]);
  if (!calls.length && !file) return false;
  if (onlyFirst && resume) return true;
  const { body, findings } = await draftResume(env, applicant, calls, file);
  await DB.prepare(
    // Skipped if the person was deleted meanwhile.
    `INSERT INTO resumes (email, body, findings) SELECT ?1, ?2, ?3 WHERE EXISTS (SELECT 1 FROM applications WHERE email = ?1)
     ON CONFLICT (email) DO ${onlyFirst ? "NOTHING" : "UPDATE SET body = excluded.body, findings = excluded.findings, updated_at = excluded.updated_at, approved_at = NULL, approved_by = NULL"}`,
  )
    .bind(applicant.email, body, JSON.stringify(findings))
    .run();
  return true;
}
