"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { revalidatePath } from "next/cache";
import { getApplicant, updateStatements } from "@/lib/applicants";
import { describeChanges } from "@/lib/application";
import { requireAdmin } from "@/lib/auth";
import { checkLicenseOf } from "@/lib/license-check";
import { notifyAdmins } from "@/lib/live";
import { licenseDigits } from "@/lib/tdlr";
import type { CallResult } from "./call-actions";

/** Checks their license number with TDLR. `typed` is a new number to save first. */
export async function checkLicense(id: number, typed?: string): Promise<CallResult> {
  const admin = await requireAdmin();
  const { DB } = getCloudflareContext().env;
  const person = (await getApplicant(DB, id))?.current;
  if (!person) return { ok: false, message: "This candidate no longer exists." };
  const number = (typeof typed === "string" ? typed.trim() : person.licenseNumber) ?? "";
  if (!licenseDigits(number) || number.length > 60) return { ok: false, message: "Enter the license number, such as 870745." };
  const after = { ...person, licensed: true, licenseNumber: number };
  const changes = describeChanges(person, after);
  if (changes) await DB.batch(updateStatements(DB, person.id, after, admin, changes));
  let result: CallResult;
  try {
    const check = await checkLicenseOf(DB, after);
    result = { ok: true, message: check?.summary ?? "" };
  } catch (error) {
    console.error("Checking a license failed:", error);
    result = { ok: false, message: `${changes ? "The number is saved, but " : ""}TDLR’s list isn’t answering right now. Try again in a few minutes.` };
  }
  revalidatePath("/admin", "layout");
  notifyAdmins();
  return result;
}

/** Checks up to ten saved numbers at once. The app sends the next ten after these. */
export async function checkLicenses(ids: number[]): Promise<CallResult & { checked: number; missed: number }> {
  await requireAdmin();
  const { DB } = getCloudflareContext().env;
  const wanted = [...new Set(Array.isArray(ids) ? ids : [])].filter(Number.isSafeInteger).slice(0, 10);
  const answers = await Promise.allSettled(
    wanted.map(async (id) => {
      const person = (await getApplicant(DB, id))?.current;
      return person?.state === "TX" ? checkLicenseOf(DB, person) : null;
    }),
  );
  const checked = answers.filter((a) => a.status === "fulfilled" && a.value).length;
  const missed = answers.filter((a) => a.status === "rejected").length;
  for (const a of answers) if (a.status === "rejected") console.error("Checking a license failed:", a.reason);
  if (checked) {
    revalidatePath("/admin", "layout");
    notifyAdmins();
  }
  return { ok: !missed, message: missed ? "TDLR’s list isn’t answering right now. Try again in a few minutes." : "", checked, missed };
}
