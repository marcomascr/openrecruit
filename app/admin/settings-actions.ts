"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { revalidatePath } from "next/cache";
import { cleanEmail } from "@/lib/application";
import { requireAdmin } from "@/lib/auth";
import type { SaveResult } from "@/lib/contractor";
import { sendTest } from "@/lib/email";
import { canTryEmail, loadSite, parseDetails, saveStatements } from "@/lib/settings";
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

/** Sends one email, and only turns email on if Resend accepts it. */
export async function turnOnEmail(): Promise<CallResult> {
  const admin = await requireAdmin();
  const { env } = getCloudflareContext();
  const site = await loadSite(env);
  if (!canTryEmail(env, site)) return { ok: false, message: "Finish the steps above first." };
  try {
    await sendTest(env, admin);
  } catch (error) {
    console.error("Turning on email failed:", error);
    return { ok: false, message: "Resend didn’t accept the email, so email is still off. Check that your domain is verified there, and that “Send email from” uses it." };
  }
  await env.DB.batch(saveStatements(env.DB, { emailOnFor: site.fromEmail }));
  revalidatePath("/", "layout");
  return { ok: true, message: `Email is on. We sent a test to ${admin}.` };
}

export async function turnOffEmail(): Promise<CallResult> {
  await requireAdmin();
  const { DB } = getCloudflareContext().env;
  await DB.batch(saveStatements(DB, { emailOnFor: "" }));
  revalidatePath("/", "layout");
  return { ok: true, message: "Email is off." };
}
