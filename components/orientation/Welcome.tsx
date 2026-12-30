"use client";

import Link from "next/link";
import { useEffect } from "react";
import { sectionIds, type SectionId } from "@/content/orientation/types";
import { ui } from "@/content/orientation/ui";
import type { Locale } from "@/lib/text";
import { LanguageLink } from "./LanguageLink";
import type { Account } from "./OrientationPages";
import { Picture } from "./pictures";
import { useSaved } from "./progress";
import { useAccount } from "./useAccount";

const button = "inline-flex min-h-12 items-center justify-center border border-black bg-black px-6 text-[0.8125rem] font-medium tracking-[0.04em] text-white uppercase transition-colors duration-200 hover:bg-white hover:text-black";

export function Welcome({ locale, minutes, account, business }: { business: string; locale: Locale; minutes: Partial<Record<SectionId, number>>; account: Account | null }) {
  const say = ui[locale];
  useAccount(account, locale);
  const saved = useSaved();
  const done = saved ? sectionIds.filter((id) => saved.done[id]).length : 0;
  const label = (id: SectionId) => (saved?.done[id] ? say.again : saved?.at[id] ? say.resume : say.start);

  // A language set by an earlier visit shouldn't leave the browser reading Spanish with an English voice.
  useEffect(() => {
    document.documentElement.lang = locale;
    return () => void (document.documentElement.lang = "en");
  }, [locale]);

  return (
    <div lang={locale}>
      <header className="border-b border-line">
        <div className="wrap flex min-h-14 items-center justify-between">
          <Link href="/" className="py-2 text-lg font-semibold tracking-[-0.03em]">{business}</Link>
          <LanguageLink locale={locale} />
        </div>
      </header>
      <main id="main" tabIndex={-1} className="wrap pt-8 pb-20 outline-none md:pt-16">
        <div className="grid gap-x-16 gap-y-8 lg:grid-cols-2 lg:items-center">
          <div>
            <h1 className="display">{say.heading}</h1>
            {say.intro.map((p, i) => <p key={p} className={i ? "mt-3 max-w-xl leading-relaxed text-muted" : "lead mt-5 max-w-xl"}>{p}</p>)}
            <Link href={`${say.path}/job`} className={`${button} mt-7 w-full sm:w-auto`}>{label("job")}</Link>
          </div>
          <Picture name="crew" alt="" className="mx-auto w-full max-w-md lg:max-w-none" />
        </div>

        <dl className="mt-12 grid border-b border-line md:grid-cols-3 md:gap-x-8 md:border-b-0">
          {say.facts.map(([term, detail]) => (
            <div key={term} className="border-t border-line py-4">
              <dt className="font-medium">{term}</dt>
              <dd className="mt-0.5 text-muted">{detail}</dd>
            </div>
          ))}
        </dl>

        <section aria-labelledby="sections-title" className="mt-12">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h2 id="sections-title" className="text-2xl font-semibold tracking-[-0.03em]">{say.sectionsHeading}</h2>
            <p className="min-h-6 text-muted">{saved && say.doneCount(done, sectionIds.length)}</p>
          </div>
          <ol className="mt-4 border-b border-line">
            {sectionIds.map((id, i) => {
              const ready = minutes[id] !== undefined;
              const row = (
                <>
                  <span className="w-6 shrink-0 text-muted tabular-nums">{i + 1}</span>
                  <span className="min-w-0 grow">
                    <span className="block text-lg font-medium tracking-[-0.02em]">{say.sections[id]}</span>
                    <span className="block text-sm text-muted">
                      {ready ? say.minutes(minutes[id]!) : say.soon}
                      {saved?.done[id] && ` · ${say.completed}`}
                    </span>
                  </span>
                  {ready && <span className="shrink-0 text-sm font-medium underline underline-offset-4">{label(id)}</span>}
                </>
              );
              const layout = "flex min-h-18 items-center gap-3 py-3";
              return (
                <li key={id} className="border-t border-line">
                  {ready ? <Link href={`${say.path}/${id}`} className={`${layout} hover:bg-paper`}>{row}</Link> : <div className={layout}>{row}</div>}
                </li>
              );
            })}
          </ol>
        </section>
        <p className="mt-8 max-w-3xl text-sm leading-relaxed text-muted">{say.notice}</p>
      </main>
    </div>
  );
}
