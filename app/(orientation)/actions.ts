"use server";

import { formatName } from "@/lib/name";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { headers } from "next/headers";
import { after } from "next/server";
import { ui } from "@/content/orientation/ui";
import { currentByEmail } from "@/lib/applicants";
import { getSessionEmail } from "@/lib/auth";
import { formatPhone, phoneProblem } from "@/lib/contact";
import { cleanSections, matchByPhone, requireOrientation, saveContact, saveToAccount, saveToDevice } from "@/lib/orientation";
import { text, type Locale } from "@/lib/text";

// Everything these receive comes from the browser, so it could be anything.
const toLocale = (value: unknown): Locale => (value === "es" ? "es" : "en");

async function allowed() {
  const ip = (await headers()).get("cf-connecting-ip") ?? "unknown";
  return (await getCloudflareContext().env.LOGIN_LIMIT.limit({ key: `orientation:${ip}` })).success;
}

/** Saves completed sections for someone signed in, or for a device whose owner left their details. */
export async function saveProgress(language: string, sections: string[]) {
  requireOrientation();
  const ids = cleanSections(sections);
  if (!ids.length || !(await allowed())) return;
  const { DB } = getCloudflareContext().env;
  const email = await getSessionEmail();
  const person = email && (await currentByEmail(DB, email));
  if (person) await saveToAccount(DB, person, toLocale(language), ids);
  else await saveToDevice(DB, toLocale(language), ids);
}

export type ContactResult = { errors?: { name?: string; phone?: string; zip?: string }; message?: string; saved?: boolean };

export async function leaveContact(language: string, sections: string[], _: ContactResult, form: FormData): Promise<ContactResult> {
  requireOrientation();
  const locale = toLocale(language);
  const say = ui[locale].contact;
  const field = (key: string) => String(form.get(key) ?? "").replace(/\s+/g, " ").trim();

  const name = formatName(field("name"));
  const phone = formatPhone(field("phone"));
  const zip = field("zip").match(/^(\d{5})(-?\d{4})?$/)?.[1];
  const errors = {
    name: !name || name.length > 120 ? text[locale].errors.name : undefined,
    phone: phoneProblem(phone, locale) ?? undefined,
    zip: zip ? undefined : text[locale].errors.zip,
  };
  if (!zip || errors.name || errors.phone) return { errors, message: say.fix };
  // Hidden field that people never see. Bots that fill it get a normal-looking result.
  if (form.get("website")) return { saved: true };

  try {
    if (!(await allowed())) return { message: say.tooMany };
    const { DB } = getCloudflareContext().env;
    const id = await saveContact(DB, { name, phone, zip }, locale, cleanSections(sections));
    // After the response, so neither the answer nor its timing shows whether we already know this person.
    after(() => matchByPhone(DB, id, { name, phone }).catch((error) => console.error("Matching an orientation failed:", error)));
    return { saved: true };
  } catch (error) {
    console.error("Saving orientation details failed:", error);
    return { message: say.notSaved };
  }
}
