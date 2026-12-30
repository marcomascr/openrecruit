"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { revalidatePath } from "next/cache";
import { getApplicant, setStatus } from "@/lib/applicants";
import { givesAway } from "@/lib/anonymous";
import { requireAdmin } from "@/lib/auth";
import { getCompany } from "@/lib/contractors";
import { sendLetter } from "@/lib/email";
import { canEmail, loadSite } from "@/lib/settings";
import { notifyAdmins } from "@/lib/live";
import { setPlacement } from "@/lib/placements";
import type { CallResult } from "./call-actions";

const tooLong = "That’s too long. Keep the subject under 150 characters and the message under 4,000.";
const tidy = (subject: string, body: string) => ({ title: subject.replace(/\s+/g, " ").trim(), text: body.replace(/\r\n?/g, "\n").trim() });

/**
 * Emails a contractor about one candidate, without saying who it is. Keeps a copy in the contractor's notes,
 * and records the person as sent when it's for a need.
 */
export async function emailProfile(personId: number, companyId: number, needId: number | null, subject: string, body: string, agreed: boolean): Promise<CallResult> {
  const admin = await requireAdmin();
  const { env } = getCloudflareContext();
  const [found, contractor] = await Promise.all([getApplicant(env.DB, personId), getCompany(env.DB, companyId)]);
  if (!found) return { ok: false, message: "This candidate no longer exists." };
  if (!contractor) return { ok: false, message: "This contractor no longer exists." };
  const person = found.current;
  const { company, needs } = contractor;
  if (!company.email) return { ok: false, message: "Add an email address for this contractor first." };
  if (needId && !needs.some((n) => n.id === needId && !n.closedAt)) return { ok: false, message: "This need is closed, or no longer exists." };
  if (!agreed) return { ok: false, message: "Get the candidate’s OK first." };
  if (!canEmail(env, await loadSite(env))) return { ok: false, message: "Email is off. Turn it on in Business settings first." };
  const { title, text } = tidy(subject, body);
  if (!title || !text) return { ok: false, message: "Write a subject and a message." };
  if (title.length > 150 || text.length > 4000) return { ok: false, message: tooLong };
  const shown = givesAway(person, `${title}\n${text}`);
  if (shown) return { ok: false, message: `This has the candidate’s ${shown} in it. Take it out before you send.` };

  const note = `Emailed about candidate ${person.id}: ${title}\n\n${text}`;
  // A second click, or trying again after a slow answer.
  const already = await env.DB.prepare("SELECT 1 FROM company_notes WHERE company_id = ? AND body = ? AND created_at > strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-10 minutes')").bind(company.id, note).first();
  if (already) return { ok: false, message: "You already sent them this email a few minutes ago." };
  try {
    await sendLetter(env, company.email, title, text);
  } catch (error) {
    console.error("Emailing a contractor failed:", error);
    return { ok: false, message: "The email wasn’t sent. Try again in a minute." };
  }
  // It is sent by now, so a problem here must not look like it wasn't.
  try {
    await env.DB.batch([
      env.DB.prepare("INSERT INTO company_notes (company_id, admin, body) VALUES (?, ?, ?)").bind(company.id, admin, note),
      env.DB.prepare("INSERT INTO activity (email, admin, kind, body) VALUES (?, ?, 'note', ?)").bind(person.email, admin, `Profile emailed to ${company.name}, without their name or contact details.`),
    ]);
    // Never takes someone back from Interviewed or Hired.
    const there = needId && (await env.DB.prepare("SELECT 1 FROM placements WHERE email = ? AND need_id = ?").bind(person.email, needId).first());
    if (needId && !there) await setPlacement(env.DB, person.id, needId, "sent", admin);
  } catch (error) {
    console.error("Saving a sent profile failed:", error);
    return { ok: true, message: "Email sent, but not everything could be saved in your notes." };
  }
  revalidatePath("/admin", "layout");
  notifyAdmins();
  return { ok: true, message: "Email sent." };
}

/** Emails one candidate what an admin wrote, and keeps a copy in their timeline. */
export async function emailCandidate(id: number, subject: string, body: string): Promise<CallResult> {
  const admin = await requireAdmin();
  const { env } = getCloudflareContext();
  const person = (await getApplicant(env.DB, id))?.current;
  if (!person) return { ok: false, message: "This candidate no longer exists." };
  if (!canEmail(env, await loadSite(env))) return { ok: false, message: "Email is off. Turn it on in Business settings first." };
  const { title, text } = tidy(subject, body);
  if (!title || !text) return { ok: false, message: "Write a subject and a message." };
  if (title.length > 150 || text.length > 4000) return { ok: false, message: tooLong };

  const note = `Emailed: ${title}\n\n${text}`;
  // A second click, or trying again after a slow answer.
  const already = await env.DB.prepare("SELECT 1 FROM activity WHERE email = ? AND kind = 'note' AND body = ? AND created_at > strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-10 minutes')").bind(person.email, note).first();
  if (already) return { ok: false, message: "You already sent them this email a few minutes ago." };
  try {
    await sendLetter(env, person.email, title, text);
  } catch (error) {
    console.error("Emailing a candidate failed:", error);
    return { ok: false, message: "The email wasn’t sent. Try again in a minute." };
  }
  // It is sent by now, so a problem here must not look like it wasn't.
  try {
    await env.DB.prepare("INSERT INTO activity (email, admin, kind, body) VALUES (?, ?, 'note', ?)").bind(person.email, admin, note).run();
    if (person.status === "new") await setStatus(env.DB, [person.id], "contacted", admin);
  } catch (error) {
    console.error("Saving a sent email failed:", error);
    return { ok: true, message: "Email sent, but it couldn’t be added to their timeline." };
  }
  revalidatePath("/admin", "layout");
  notifyAdmins();
  return { ok: true, message: "Email sent." };
}
