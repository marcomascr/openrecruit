"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { addApplication, currentByEmail, deleteApplicants, getApplicant, moveStatements, setStatus, updateStatements } from "@/lib/applicants";
import { describeChanges, isStatus, parseApplication, rejected, type FormResult } from "@/lib/application";
import { endSession, requireAdmin } from "@/lib/auth";
import { PAGE_SIZE } from "@/lib/filters";
import { moveInterview } from "@/lib/interviews";
import { checkNewLicense } from "@/lib/license-check";
import { notifyAdmins } from "@/lib/live";
import { linkApplication } from "@/lib/orientation";
import { parseSource } from "@/lib/source";
import { lookupZip } from "@/lib/zip";

function refresh() {
  revalidatePath("/admin", "layout");
  notifyAdmins();
}

const cleanIds = (ids: unknown) =>
  (Array.isArray(ids) ? ids : []).filter((id): id is number => Number.isSafeInteger(id) && id > 0).slice(0, PAGE_SIZE);

export async function changeStatus(ids: number[], status: string) {
  const admin = await requireAdmin();
  if (!isStatus(status)) throw new Error("Unknown status");
  await setStatus(getCloudflareContext().env.DB, cleanIds(ids), status, admin);
  refresh();
}

export async function removeApplicants(ids: number[]) {
  await requireAdmin();
  await deleteApplicants(getCloudflareContext().env, cleanIds(ids));
  refresh();
}

export async function removeApplicant(id: number) {
  await removeApplicants([id]);
  redirect("/admin");
}

/** Adds someone who didn't use the public form. Sends no email. */
export async function addCandidate(_: FormResult, form: FormData): Promise<FormResult> {
  const admin = await requireAdmin();
  const parsed = parseApplication(form, lookupZip, undefined, "en", true);
  if ("errors" in parsed) return rejected(parsed.errors);
  const a = parsed.data;
  const { DB } = getCloudflareContext().env;
  if (await currentByEmail(DB, a.email)) return rejected({ email: "This person is already a candidate. Search for their email in the list." });

  const id = await addApplication(DB, a, parseSource(form));
  await DB.prepare("INSERT INTO activity (email, admin, kind, body) VALUES (?, ?, 'note', 'Added by hand, not through the website form.')").bind(a.email, admin).run();
  if (form.get("contacted") === "yes") await setStatus(DB, [id], "contacted", admin);
  // Picks up orientation progress they left earlier. The candidate is already saved, so a problem here must not fail it.
  await linkApplication(DB, a).catch((error) => console.error("Linking an orientation failed:", error));
  await checkNewLicense(DB, { ...a, id });
  refresh();
  redirect(`/admin/applicants/${id}`);
}

export async function editApplicant(id: number, _: FormResult, form: FormData): Promise<FormResult> {
  const admin = await requireAdmin();
  const { DB } = getCloudflareContext().env;
  const person = await getApplicant(DB, id);
  if (!person) return { message: "This candidate no longer exists." };
  const before = person.current;
  const parsed = parseApplication(form, lookupZip, before, "en", true);
  if ("errors" in parsed) return rejected(parsed.errors);
  const after = parsed.data;
  const changes = describeChanges(before, after);
  if (!changes) return { saved: true, message: "Nothing changed." };

  const statements = updateStatements(DB, before.id, after, admin, changes);
  if (after.email !== before.email) {
    const taken = await DB.prepare("SELECT 1 FROM applications WHERE email = ? LIMIT 1").bind(after.email).first();
    if (taken) return rejected({ email: "Another candidate already uses this address." });
    // Moves the whole record, so earlier applications, calls, and notes stay with the person.
    statements.push(...moveStatements(DB, before.email, after.email));
  }
  await DB.batch(statements);
  if (after.email !== before.email) await moveInterview(getCloudflareContext().env, before.email, after.email).catch((error) => console.error("Moving an interview link failed:", error));
  if (after.licenseNumber !== before.licenseNumber) await checkNewLicense(DB, { ...after, id: before.id });
  refresh();
  return { saved: true, message: "Changes saved." };
}

export async function addNote(id: number, form: FormData) {
  const admin = await requireAdmin();
  const note = String(form.get("note") ?? "").trim().slice(0, 4000);
  if (!note) return;
  await getCloudflareContext()
    .env.DB.prepare("INSERT INTO activity (email, admin, kind, body) SELECT email, ?, 'note', ? FROM applications WHERE id = ?")
    .bind(admin, note, id)
    .run();
  refresh();
}

export async function adminSignOut() {
  await endSession("admin");
  redirect("/admin/login");
}
