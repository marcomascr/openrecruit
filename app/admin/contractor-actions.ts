"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { parseCompany, parseNeed, type SaveResult } from "@/lib/contractor";
import { saveCompany, saveNeed } from "@/lib/contractors";
import { notifyAdmins } from "@/lib/live";
import { changePlacement, setPlacement } from "@/lib/placements";
import { lookupZip } from "@/lib/zip";

function refresh() {
  revalidatePath("/admin", "layout");
  notifyAdmins();
}
const isId = (id: unknown): id is number => Number.isSafeInteger(id) && (id as number) > 0;
const FIX = "Not saved yet. Check the marked fields.";

/** Adds a company, or changes the one with this id. */
export async function submitCompany(id: number | null, _: SaveResult, form: FormData): Promise<SaveResult> {
  await requireAdmin();
  const parsed = parseCompany(form, lookupZip);
  if ("errors" in parsed) return { errors: parsed.errors, message: FIX };
  const saved = await saveCompany(getCloudflareContext().env.DB, isId(id) ? id : null, parsed.data);
  if (!saved) return { errors: { name: "This company is already in your list." }, message: FIX };
  refresh();
  if (!id) redirect(`/admin/contractors/${saved}`);
  return { saved: true };
}

export async function submitNeed(companyId: number, id: number | null, _: SaveResult, form: FormData): Promise<SaveResult> {
  await requireAdmin();
  const parsed = parseNeed(form, lookupZip);
  if ("errors" in parsed) return { errors: parsed.errors, message: FIX };
  const saved = isId(companyId) ? await saveNeed(getCloudflareContext().env.DB, companyId, isId(id) ? id : null, parsed.data) : null;
  if (!saved) return { message: "This company no longer exists." };
  refresh();
  if (!id) redirect(`/admin/contractors/${companyId}/needs/${saved}`);
  return { saved: true };
}

export async function addCompanyNote(companyId: number, form: FormData) {
  const admin = await requireAdmin();
  const note = String(form.get("note") ?? "").trim().slice(0, 4000);
  if (!note || !isId(companyId)) return;
  await getCloudflareContext().env.DB.prepare("INSERT INTO company_notes (company_id, admin, body) SELECT id, ?, ? FROM companies WHERE id = ?").bind(admin, note, companyId).run();
  refresh();
}

/** Records that a candidate was sent for a need, or what happened after. */
export async function recordPlacement(personId: number, needId: number, stage: string) {
  const admin = await requireAdmin();
  const result = await setPlacement(getCloudflareContext().env.DB, personId, needId, stage, admin);
  if (result.ok) refresh();
  return result;
}

export async function updatePlacement(id: number, stage: string | null) {
  const admin = await requireAdmin();
  const result = await changePlacement(getCloudflareContext().env.DB, id, stage, admin);
  if (result.ok) refresh();
  return result;
}

/** Closing keeps the need, so it can be opened again. */
export async function closeNeed(id: number, closed: boolean) {
  await requireAdmin();
  await getCloudflareContext().env.DB.prepare("UPDATE needs SET closed_at = iif(?, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), NULL) WHERE id = ?").bind(closed ? 1 : 0, id).run();
  refresh();
}

export async function removeNeed(companyId: number, id: number) {
  await requireAdmin();
  await getCloudflareContext().env.DB.prepare("DELETE FROM needs WHERE id = ? AND company_id = ?").bind(id, companyId).run();
  refresh();
  redirect(`/admin/contractors/${companyId}`);
}

export async function removeCompany(id: number) {
  await requireAdmin();
  const { DB } = getCloudflareContext().env;
  await DB.batch(["DELETE FROM placements WHERE company_id = ?", "DELETE FROM company_notes WHERE company_id = ?", "DELETE FROM needs WHERE company_id = ?", "DELETE FROM companies WHERE id = ?"].map((q) => DB.prepare(q).bind(id)));
  refresh();
  redirect("/admin/contractors");
}
