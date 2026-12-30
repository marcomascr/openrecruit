import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Metadata } from "next";
import Link from "next/link";
import { submitApplication } from "@/app/(site)/apply/actions";
import { states } from "@/lib/licensing";
import { canEmail } from "@/lib/settings";
import { getSite } from "@/lib/site-page";
import { links } from "@/lib/site";
import { text, type Locale } from "@/lib/text";
import { ApplicationForm } from "./ApplicationForm";

export const applyMetadata = (locale: Locale): Metadata => ({
  title: text[locale].apply.title,
  description: text[locale].apply.description,
  alternates: { canonical: text[locale].path, languages: { en: text.en.path, es: text.es.path } },
});

/** The application page in either language. */
export async function ApplyPage({ locale }: { locale: Locale }) {
  const emailOn = canEmail(getCloudflareContext().env, await getSite());
  const { apply: say, other } = text[locale];
  // On computers the form sits beside the heading, so the submit button is on screen without scrolling.
  return (
    <div lang={locale} className="wrap grid gap-x-16 gap-y-8 pt-28 pb-20 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:pt-24">
      <div className="lg:col-span-4">
        <h1 className="text-[clamp(2.125rem,3.3vw,3.25rem)] leading-none font-semibold tracking-[-0.04em] text-balance uppercase">{say.heading}</h1>
        <p className="mt-4 text-lg text-muted">{say.intro}</p>
        <Link href={text[other.locale].path} lang={other.locale} hrefLang={other.locale} className="mt-1 inline-flex min-h-11 items-center underline underline-offset-4">{other.label}</Link>
      </div>
      <div className="lg:col-span-8 lg:row-span-2">
        <ApplicationForm states={states} action={submitApplication.bind(null, locale)} locale={locale} />
        {emailOn && (
          <p className="mt-6 text-muted">
            {say.applied} <Link href={links.account} className="text-black underline underline-offset-4">{say.signIn}</Link>
          </p>
        )}
      </div>
      <section aria-labelledby="need-title" className="mt-8 lg:col-span-4 lg:mt-0">
        <h2 id="need-title" className="font-medium">{say.needHeading}</h2>
        <dl className="mt-3 border-b border-line text-[0.9375rem]">
          {say.needs.map(([term, detail]) => (
            <div key={term} className="border-t border-line py-3">
              <dt className="font-medium">{term}</dt>
              <dd className="mt-0.5 leading-normal text-muted">{detail}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
