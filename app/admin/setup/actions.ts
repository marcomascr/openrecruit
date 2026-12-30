"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { openSession } from "@/lib/auth";
import type { SaveResult } from "@/lib/contractor";
import { cleanSiteUrl, parseDetails } from "@/lib/settings";
import { createOwner, getOwner, isSetupCode } from "@/lib/setup";
import { tooManyTries } from "@/lib/sign-in";

/** Where the site is, from the address this page was opened at. Cloudflare only sends us hosts that are ours. */
async function origin() {
  const host = (await headers()).get("host") ?? "localhost:3000";
  return cleanSiteUrl(`${host.startsWith("localhost") ? "http" : "https"}://${host}`) ?? "";
}

/** The first visit makes the owner. After that, the same code signs the owner in. */
export async function setUp(_: SaveResult, form: FormData): Promise<SaveResult> {
  try {
    const { env } = getCloudflareContext();
    const limited = await tooManyTries();
    if (limited) return { message: limited };
    // Checked before anything else, so nobody without it learns more about this site.
    if (!(await isSetupCode(env, String(form.get("code") ?? "")))) return { errors: { code: "That isn’t the setup code. It’s the SETUP_CODE you chose on Cloudflare." } };

    let owner = await getOwner(env);
    if (!owner) {
      form.set("url", await origin());
      const parsed = parseDetails(form);
      if ("errors" in parsed) return { errors: parsed.errors as Record<string, string> };
      if (!(await createOwner(env.DB, parsed.data.recruiterEmail, parsed.data))) return { message: "Someone just finished setting up this site. Load the page again to sign in." };
      owner = parsed.data.recruiterEmail;
    }
    await openSession("admin", owner);
  } catch (error) {
    console.error("Setting up failed:", error);
    return { message: "That didn’t work. Try again in a minute." };
  }
  redirect("/admin/settings");
}
