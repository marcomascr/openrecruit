"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { revalidatePath } from "next/cache";
import { cleanEmail } from "@/lib/application";
import { requireAdmin } from "@/lib/auth";
import type { SaveResult } from "@/lib/contractor";
import { sendTest } from "@/lib/email";
import { canEmail, loadSite, parseDetails, saveStatements } from "@/lib/settings";
import type { CallResult } from "./call-actions";

export async function saveSettings(_: SaveResult, form: FormData): Promise<SaveResult> {
  await requireAdmin();
  const parsed = parseDetails(form);
  if ("errors" in parsed) return { errors: parsed.errors as Record<string, string> };
  try {
    const { DB } = getCloudflareContext().env;
    await DB.batch(saveStatements(DB, parsed.data));
  } catch (error) {
    console.error("Saving settings failed:", error);
    return { message: "Your changes were not saved. Try again in a minute." };
  }
  revalidatePath("/", "layout");
  return { saved: true };
}

export async function addAdmin(_: SaveResult, form: FormData): Promise<SaveResult> {
  await requireAdmin();
  const email = cleanEmail(form.get("email"));
  if (!email) return { errors: { email: "Enter an email address like name@example.com." } };
  await getCloudflareContext().env.DB.prepare("INSERT INTO admins (email) VALUES (?) ON CONFLICT DO NOTHING").bind(email).run();
  revalidatePath("/admin/settings");
  return { saved: true };
}

/** Their passkeys go too, so adding them again later doesn't bring back an old device. */
export async function removeAdmin(email: string): Promise<CallResult> {
  const admin = await requireAdmin();
  if (email === admin) return { ok: false, message: "You can’t remove yourself." };
  const { DB } = getCloudflareContext().env;
  await DB.batch([DB.prepare("DELETE FROM admins WHERE email = ?").bind(String(email)), DB.prepare("DELETE FROM passkeys WHERE email = ?").bind(String(email))]);
  revalidatePath("/admin/settings");
  return { ok: true, message: "Removed." };
}

export async function testEmail(): Promise<CallResult> {
  const admin = await requireAdmin();
  const { env } = getCloudflareContext();
  if (!canEmail(env, await loadSite(env))) return { ok: false, message: "Finish the steps above first." };
  try {
    await sendTest(env, admin);
  } catch (error) {
    console.error("The test email failed:", error);
    return { ok: false, message: "Resend didn’t accept the email. Check that your domain is verified there, and that the address to send from uses it." };
  }
  return { ok: true, message: `Sent to ${admin}. Check your inbox.` };
}
