"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { addApplication } from "@/lib/applicants";
import { parseApplication, rejected, type FormResult } from "@/lib/application";
import { sendApplicationAlert, sendApplicationConfirmation } from "@/lib/email";
import { notifyAdmins } from "@/lib/live";
import { orientationOpen } from "@/lib/flags";
import { linkApplication } from "@/lib/orientation";
import { canEmail, loadSite } from "@/lib/settings";
import { parseSource } from "@/lib/source";
import { text } from "@/lib/text";
import { lookupZip } from "@/lib/zip";

const MAX_CONFIRMATIONS_PER_DAY = 2;

/** `language` comes from the page, but the browser sends it back, so it could be anything. */
export async function submitApplication(language: string, _: FormResult, form: FormData): Promise<FormResult> {
  const locale = language === "es" ? "es" : "en";
  const { path, errors } = text[locale];
  const parsed = parseApplication(form, lookupZip, undefined, locale);
  if ("errors" in parsed) return rejected(parsed.errors, locale);
  const a = parsed.data;
  const next = `${path}/received?${new URLSearchParams({ state: a.state, licensed: a.licensed ? "yes" : "no" })}`;

  // Hidden field that people never see. Bots that fill it get a normal-looking result.
  if (form.get("website")) redirect(next);

  try {
    const { env } = getCloudflareContext();
    const ip = (await headers()).get("cf-connecting-ip") ?? "unknown";
    const { success } = await env.APPLY_LIMIT.limit({ key: ip });
    if (!success) return { message: errors.tooMany };

    const source = parseSource(form);
    const id = await addApplication(env.DB, a, source);
    notifyAdmins();

    // The application is already saved, so an email problem must not fail it.
    after(async () => {
      if (orientationOpen) await linkApplication(env.DB, a).catch((error) => console.error("Linking an orientation failed:", error));
      if (!canEmail(env, await loadSite(env))) return;
      await sendApplicationAlert(env, { ...a, ...source }, id).catch((error) => console.error("Application alert email failed:", error));
      try {
        // Capped, so the form can't be used to flood someone else's inbox.
        const recent = await env.DB.prepare(
          "SELECT count(*) AS n FROM applications WHERE email = ? AND id <= ? AND created_at > strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-1 day')",
        )
          .bind(a.email, id)
          .first<{ n: number }>();
        if (recent && recent.n <= MAX_CONFIRMATIONS_PER_DAY) await sendApplicationConfirmation(env, a);
      } catch (error) {
        console.error("Confirmation email failed:", error);
      }
    });
  } catch (error) {
    console.error("Saving application failed:", error);
    const site = await loadSite(getCloudflareContext().env).catch(() => null);
    return { message: errors.notSaved(site?.candidateEmail ?? "") };
  }

  redirect(next);
}
