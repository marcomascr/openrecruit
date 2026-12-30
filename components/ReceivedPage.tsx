import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Metadata } from "next";
import Link from "next/link";
import { orientationOpen } from "@/lib/flags";
import { isStateCode, licenseGuidance, licensing } from "@/lib/licensing";
import { canEmail } from "@/lib/settings";
import { getSite } from "@/lib/site-page";
import { links } from "@/lib/site";
import { text, type Locale } from "@/lib/text";
import { Button } from "./Button";
import { PageShell } from "./PageShell";

export const receivedMetadata = (locale: Locale): Metadata => ({ title: text[locale].received.title, robots: { index: false } });

export type ReceivedProps = { searchParams: Promise<{ state?: string | string[]; licensed?: string | string[] }> };

/** The confirmation page in either language. */
export async function ReceivedPage({ locale, searchParams }: ReceivedProps & { locale: Locale }) {
  const { state, licensed } = await searchParams;
  const emailOn = canEmail(getCloudflareContext().env, await getSite());
  const { received: say, other } = text[locale];
  const place = licensed === "no" && typeof state === "string" && isStateCode(state) ? licensing[state] : null;
  const query = place ? `?${new URLSearchParams({ state: String(state), licensed: "no" })}` : "";

  return (
    <div lang={locale}>
      <PageShell title={say.heading} intro={say.intro}>
        {place ? (
          <section aria-labelledby="license-title" className="max-w-3xl border-t border-black pt-6">
            <h2 id="license-title" className="text-3xl font-medium tracking-[-0.035em] uppercase">{say.next(place.name)}</h2>
            <p className="mt-4 max-w-2xl leading-relaxed text-muted">{licenseGuidance(place, locale)}</p>
            <Button href={place.url} className="mt-8">{say.steps}</Button>
            <p className="mt-4 text-sm text-muted">{say.opens(place.agency)}</p>
          </section>
        ) : (
          orientationOpen && <Button href={locale === "es" ? links.orientationSpanish : links.orientation}>{say.orientation}</Button>
        )}
        {emailOn && (
          <p className="mt-12 text-muted">
            {say.changed} <Link href={links.account} className="text-black underline underline-offset-4">{say.signIn}</Link>
          </p>
        )}
        <p className="mt-4">
          <Link href={`${text[other.locale].path}/received${query}`} lang={other.locale} hrefLang={other.locale} className="underline underline-offset-4">{other.locale === "es" ? "Ver en español" : "View in English"}</Link>
        </p>
      </PageShell>
    </div>
  );
}
