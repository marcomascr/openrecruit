"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { getApplicant } from "@/lib/applicants";
import { requireAdmin } from "@/lib/auth";
import { checkAvailability } from "@/lib/availability";
import { findKeywords } from "@/lib/keywords";
import { notifyAdmins } from "@/lib/live";
import { makeDraft } from "@/lib/make-resume";
import { importCalls, QuoError, startListening } from "@/lib/quo";
import { loadSite } from "@/lib/settings";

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

export async function getCalls(id: number): Promise<CallResult> {
  await requireAdmin();
  const { env, applicant } = await find(id);
  if (!applicant) return gone;
  try {
    const { found, added } = await importCalls(env, applicant.phone);
    if (added) {
      // The calls are saved by now, so a problem here only leaves them unchecked.
      await checkAvailability(env, { email: applicant.email }).catch((error) => console.error("Checking availability failed:", error));
      // Nobody is waiting for these, so they come after the reply.
      getCloudflareContext().ctx.waitUntil(findKeywords(env, applicant.email).then(notifyAdmins).catch((error) => console.error("Finding keywords failed:", error)));
      refresh();
    }
    if (added) return { ok: true, message: added === 1 ? "1 call added." : `${added} calls added.` };
    return { ok: true, message: found ? "No new transcripts. Quo can take a few minutes after a call, and only transcribes recorded calls." : "Quo has no calls with this number." };
  } catch (error) {
    if (error instanceof QuoError) return failed(error.message);
    console.error("Getting calls failed:", error);
    return failed("Quo couldn’t be reached. Try again in a minute.");
  }
}

export async function findAvailability(id: number): Promise<CallResult> {
  await requireAdmin();
  const { env, applicant } = await find(id);
  if (!applicant) return gone;
  const { read, failed: missed } = await checkAvailability(env, { email: applicant.email });
  if (read) refresh();
  return missed ? failed("Some calls couldn’t be read. Try again in a minute.") : { ok: true, message: "" };
}

/** `onlyFirst` leaves a resume that is already there alone. */
export async function makeResume(id: number, onlyFirst = false): Promise<CallResult> {
  await requireAdmin();
  const { env, applicant } = await find(id);
  if (!applicant) return gone;
  try {
    if (!(await makeDraft(env, applicant, onlyFirst === true))) return failed("Add a resume file or a call first.");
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

export async function connectQuo(): Promise<CallResult> {
  await requireAdmin();
  const site = await loadSite(getCloudflareContext().env);
  if ((await headers()).get("host") !== new URL(site.url).host) return failed(`Connect from ${site.url}/admin/calls, because Quo sends calls there. If that address is wrong, change it in Settings.`);
  try {
    await startListening(getCloudflareContext().env);
  } catch (error) {
    if (error instanceof QuoError) return failed(error.message);
    console.error("Connecting Quo failed:", error);
    return failed("Quo couldn’t be reached. Try again in a minute.");
  }
  refresh();
  return { ok: true, message: "Connected. New transcripts now arrive by themselves." };
}
