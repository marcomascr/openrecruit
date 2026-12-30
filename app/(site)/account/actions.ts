"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { describeChanges, parseApplication, rejected, type FormResult } from "@/lib/application";
import { currentByEmail, deletePerson, updateStatements } from "@/lib/applicants";
import { endSession, getSessionEmail } from "@/lib/auth";
import { notifyAdmins } from "@/lib/live";
import { lookupZip } from "@/lib/zip";

export async function updateApplication(_: FormResult, form: FormData): Promise<FormResult> {
  const email = await getSessionEmail();
  if (!email) redirect("/login");

  // The address always comes from the session, never from the form.
  form.set("email", email);
  try {
    const { DB } = getCloudflareContext().env;
    const before = await currentByEmail(DB, email);
    if (!before) return { message: "This application no longer exists. You can apply again at any time." };
    const parsed = parseApplication(form, lookupZip, before);
    if ("errors" in parsed) return rejected(parsed.errors);
    const a = parsed.data;
    const changes = describeChanges(before, a);
    if (changes) {
      await DB.batch(updateStatements(DB, before.id, a, null, changes));
      notifyAdmins();
    }
  } catch (error) {
    console.error("Updating application failed:", error);
    return { message: "Your changes were not saved. Try again in a minute." };
  }
  revalidatePath("/account");
  return { saved: true, message: "Your changes are saved." };
}

export async function deleteApplication() {
  const email = await getSessionEmail();
  if (!email) redirect("/login");
  await deletePerson(getCloudflareContext().env, email);
  notifyAdmins();
  await endSession();
  redirect("/account/deleted");
}

export async function signOut() {
  await endSession();
  redirect("/login");
}
