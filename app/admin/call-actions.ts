"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { revalidatePath } from "next/cache";
import { getApplicant } from "@/lib/applicants";
import { requireAdmin } from "@/lib/auth";
import { notifyAdmins } from "@/lib/live";
import { makeDraft } from "@/lib/make-resume";

/** `message` is shown as it is. `ok` says whether it is good news. */
export type CallResult = { ok: boolean; message: string };

function refresh() {
  revalidatePath("/admin", "layout");
  notifyAdmins();
}

const failed = (message: string): CallResult => ({ ok: false, message });
const gone = failed("This candidate no longer exists.");

async function find(id: number) {
  const { env } = getCloudflareContext();
  const person = Number.isSafeInteger(id) ? await getApplicant(env.DB, id) : null;
  return { env, applicant: person?.current };
}

/** `onlyFirst` leaves a resume that is already there alone. */
export async function makeResume(id: number, onlyFirst = false): Promise<CallResult> {
  await requireAdmin();
  const { env, applicant } = await find(id);
  if (!applicant) return gone;
  try {
    if (!(await makeDraft(env, applicant, onlyFirst === true))) return failed("Add a resume file first.");
  } catch (error) {
    console.error("Making a resume failed:", error);
    return failed("The resume couldn’t be made. Nothing was lost. Try again in a minute.");
  }
  refresh();
  return { ok: true, message: "Draft ready. Check it before you approve it." };
}

/** Saves edits. Approving saves too, so what gets approved is always what was on screen. */
export async function saveResume(id: number, form: FormData): Promise<CallResult> {
  const admin = await requireAdmin();
  const { env, applicant } = await find(id);
  if (!applicant) return gone;
  const body = String(form.get("body") ?? "").replace(/\r\n/g, "\n").trim();
  if (!body || body.length > 20_000) return failed("The resume needs some text, up to 20,000 characters.");
  const approve = form.get("intent") === "approve";
  await env.DB.prepare(
    `UPDATE resumes SET body = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now'),
       approved_at = CASE WHEN ? THEN strftime('%Y-%m-%dT%H:%M:%SZ', 'now') END, approved_by = CASE WHEN ? THEN ? END
     WHERE email = ?`,
  )
    .bind(body, approve ? 1 : 0, approve ? 1 : 0, admin, applicant.email)
    .run();
  refresh();
  return { ok: true, message: approve ? "Approved." : "Saved as a draft." };
}

export async function scheduleCall(id: number, form: FormData): Promise<CallResult> {
  const admin = await requireAdmin();
  const { env, applicant } = await find(id);
  if (!applicant) return gone;
  // The browser sends the exact moment, because only it knows the admin's time zone.
  const at = new Date(String(form.get("at") ?? ""));
  if (Number.isNaN(at.getTime())) return failed("Choose a date and time.");
  if (at.getTime() < Date.now()) return failed("Choose a time in the future.");
  if (at.getTime() > Date.now() + 2 * 366 * 86_400_000) return failed("Choose a time within two years.");
  const note = String(form.get("note") ?? "").trim().slice(0, 500) || null;
  const kind = form.get("kind") === "reminder" ? "reminder" : "call";
  await env.DB.prepare("INSERT INTO scheduled_calls (email, kind, at, note, admin) VALUES (?, ?, ?, ?, ?)").bind(applicant.email, kind, at.toISOString(), note, admin).run();
  refresh();
  return { ok: true, message: kind === "reminder" ? "Reminder set." : "Call scheduled." };
}

export async function finishCall(callId: number, outcome: "done" | "cancel") {
  await requireAdmin();
  const { DB } = getCloudflareContext().env;
  await (outcome === "done"
    ? DB.prepare("UPDATE scheduled_calls SET done_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE id = ?")
    : DB.prepare("DELETE FROM scheduled_calls WHERE id = ?")
  )
    .bind(callId)
    .run();
  refresh();
}
