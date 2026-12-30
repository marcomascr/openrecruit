import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import * as en from "@/content/orientation/en";
import * as es from "@/content/orientation/es";
import { sources } from "@/content/orientation/sources";
import { readySections, type SectionId } from "@/content/orientation/types";
import { ui } from "@/content/orientation/ui";
import { currentByEmail } from "@/lib/applicants";
import { getSessionEmail } from "@/lib/auth";
import { getOrientation, LANGUAGE_COOKIE, requireOrientation, type Progress } from "@/lib/orientation";
import { sha256 } from "@/lib/session";
import { getSite } from "@/lib/site-page";
import type { Locale } from "@/lib/text";
import { Player } from "./Player";
import { Welcome } from "./Welcome";

const content = { en, es };

export const orientationMetadata = (locale: Locale): Metadata => ({
  title: ui[locale].title,
  description: ui[locale].description,
  robots: { index: false, follow: false },
});

/** A signed-in applicant. `key` tells accounts apart in the browser without showing whose it is. */
export type Account = { key: string; done: Progress };

async function signedIn() {
  const email = await getSessionEmail();
  const { DB } = getCloudflareContext().env;
  const person = email && (await currentByEmail(DB, email));
  if (!person) return null;
  const saved = await getOrientation(DB, person.email);
  const account: Account = { key: (await sha256(`day-one:${person.email}`)).slice(0, 16), done: saved && !saved.unconfirmed ? saved.sections : {} };
  return { account, spanishOnly: person.languages === "es" };
}

export async function WelcomePage({ locale }: { locale: Locale }) {
  requireOrientation();
  const person = await signedIn();
  if (locale === "en") {
    // A language someone picked wins over the one on their application.
    const picked = (await cookies()).get(LANGUAGE_COOKIE)?.value;
    if (picked ? picked === "es" : person?.spanishOnly) redirect(ui.es.path);
  }
  const minutes = Object.fromEntries(readySections.map((id) => [id, content[locale].sections[id]?.minutes]));
  return <Welcome business={(await getSite()).name} locale={locale} minutes={minutes} account={person?.account ?? null} />;
}

export async function SectionPage({ locale, params }: { locale: Locale; params: Promise<{ section: string }> }) {
  requireOrientation();
  const { sections, tools, scenes } = content[locale];
  const id = (await params).section as SectionId;
  const section = readySections.includes(id) ? sections[id] : undefined;
  if (!section) notFound();

  const used = new Set(section.screens.flatMap((s) => ("tools" in s ? s.tools : [])));
  return (
    <Player
      locale={locale}
      section={section}
      // Only what this section shows, to keep the page small.
      tools={Object.fromEntries(Object.entries(tools).filter(([name]) => used.has(name as keyof typeof tools)))}
      scenes={scenes}
      sources={(sources[id] ?? []).map(({ title, url }) => ({ title, url }))}
      account={(await signedIn())?.account ?? null}
    />
  );
}
