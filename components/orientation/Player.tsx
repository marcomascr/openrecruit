"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { saveProgress } from "@/app/(orientation)/actions";
import type { PictureName, Screen, Section, SectionId, Tool, ToolName } from "@/content/orientation/types";
import { ui } from "@/content/orientation/ui";
import type { Locale } from "@/lib/text";
import { Choices } from "./Choices";
import { ContactPanel } from "./ContactPanel";
import { LanguageLink } from "./LanguageLink";
import type { Account } from "./OrientationPages";
import { Picture, preload } from "./pictures";
import { readSaved, save, useSaved } from "./progress";
import { ToolCards } from "./ToolCards";
import { ToolMatch } from "./ToolMatch";
import { useAccount } from "./useAccount";

const DONE = "done";

type Props = {
  locale: Locale;
  section: Section;
  tools: Partial<Record<ToolName, Tool>>;
  scenes: Partial<Record<PictureName, string>>;
  sources: { title: string; url: string }[];
  account: Account | null;
};

/** One section, a screen at a time. Each screen has its own address, so the browser's Back button works. */
export function Player({ locale, section, tools, scenes, sources, account }: Props) {
  const say = ui[locale];
  const { screens } = section;
  const total = screens.length;
  /** Null until the browser says where to start. Equal to `total` on the closing screen. */
  const [index, setIndex] = useState<number | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const saved = useSaved();
  useAccount(account, locale);

  useEffect(() => {
    document.documentElement.lang = locale;
    return () => void (document.documentElement.lang = "en");
  }, [locale]);

  useEffect(() => {
    const find = (id: string | undefined) => (id === DONE ? (readSaved().done[section.id] ? total : -1) : screens.findIndex((s) => s.id === id));
    const follow = () => {
      moved.current = true;
      setIndex(Math.max(0, find(location.hash.slice(1))));
    };
    if (location.hash) setIndex(Math.max(0, find(location.hash.slice(1))));
    else {
      const start = Math.max(0, find(readSaved().at[section.id]));
      history.replaceState(history.state, "", `#${screens[start]?.id ?? DONE}`);
      setIndex(start);
    }
    window.addEventListener("popstate", follow);
    return () => window.removeEventListener("popstate", follow);
  }, [screens, section.id, total]);

  // Takes keyboard and screen reader users to the new screen, but leaves the page alone when it first opens.
  useEffect(() => {
    if (index === null || !moved.current) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, [index]);

  useEffect(() => {
    const next = screens[(index ?? 0) + 1];
    if (next?.picture) preload(next.picture);
    if (next && "tools" in next) next.tools.forEach(preload);
  }, [index, screens]);

  function go(to: number) {
    moved.current = true;
    const id = screens[to]?.id ?? DONE;
    const finished = to === total;
    const first = finished && !readSaved().done[section.id];
    save((s) => {
      const at = { ...s.at, [section.id]: id };
      if (finished) delete at[section.id];
      return { ...s, at, done: first ? { ...s.done, [section.id]: new Date().toISOString() } : s.done };
    });
    // Sends every finished section, in case an earlier one didn't get through.
    if (finished && (account || readSaved().asked)) saveProgress(locale, Object.keys(readSaved().done)).catch(() => {});
    history.pushState(null, "", `#${id}`);
    setIndex(to);
  }

  const at = index ?? 0;
  const screen: Screen | undefined = screens[at];
  const number = Math.min(at + 1, total);

  return (
    <div lang={locale} className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-white">
        <div className="mx-auto flex min-h-14 w-full max-w-5xl items-center gap-3 px-2 sm:px-5">
          <Link href={say.path} className="inline-flex min-h-11 shrink-0 items-center px-2 text-sm underline underline-offset-4">{say.exit}</Link>
          <div role="progressbar" aria-label={say.progress} aria-valuemin={1} aria-valuemax={total} aria-valuenow={number} aria-valuetext={say.screenOf(number, total)} className="h-2 grow bg-line">
            <div className="h-full bg-black transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${(Math.min(at, total) / total) * 100}%` }} />
          </div>
          <LanguageLink locale={locale} path={`/${section.id}#${screen?.id ?? DONE}`} />
        </div>
      </header>

      <main id="main" tabIndex={-1} className={`mx-auto w-full max-w-5xl grow px-4 pt-5 pb-10 outline-none sm:px-7 md:pt-10 ${index === null ? "invisible" : ""}`}>
        {screen ? (
          <div key={screen.id} className={screen.picture ? "grid gap-x-12 gap-y-5 md:grid-cols-2 md:items-start" : "mx-auto max-w-2xl"}>
            {screen.picture && <Picture name={screen.picture} alt={scenes[screen.picture] ?? ""} className="mx-auto w-full max-w-80 md:sticky md:top-24 md:max-w-none" />}
            <div className="min-w-0">
              <h1 ref={heading} tabIndex={-1} className="text-[1.75rem] leading-[1.1] font-semibold tracking-[-0.035em] text-balance outline-none md:text-4xl">{screen.title}</h1>
              <div className="mt-3 grid gap-3 text-[1.0625rem] leading-relaxed md:mt-5">
                {"body" in screen && screen.body.map((p) => <p key={p}>{p}</p>)}
              </div>
              <ScreenBody screen={screen} locale={locale} tools={tools} />
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-2xl">
            <h1 ref={heading} tabIndex={-1} className="text-[1.75rem] leading-[1.1] font-semibold tracking-[-0.035em] text-balance outline-none md:text-4xl">{say.done.heading(section.title)}</h1>
            <p className="mt-3 text-[1.0625rem] leading-relaxed">{say.done.body}</p>
            <p className="mt-2 text-muted">{account ? say.done.saved : say.done.onDevice}</p>
            {!account && saved && <ContactPanel locale={locale} done={Object.keys(saved.done) as SectionId[]} asked={!!saved.asked} />}
            <Link href={say.path} className="mt-8 inline-flex min-h-12 w-full items-center justify-center border border-black px-6 text-[0.8125rem] font-medium tracking-[0.04em] uppercase transition-colors duration-200 hover:bg-black hover:text-white sm:w-auto">{say.done.toSections}</Link>
            {sources.length > 0 && (
              <details className="mt-8 border-t border-line">
                <summary className="min-h-11 cursor-pointer py-3 text-sm underline underline-offset-4">{say.done.sources}</summary>
                <ul lang="en" className="grid text-sm">
                  {sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">{s.title}</a></li>)}
                </ul>
              </details>
            )}
          </div>
        )}
      </main>

      {screen && (
        <nav aria-label={say.progress} className="sticky bottom-0 z-10 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto flex w-full max-w-5xl items-center gap-3 px-4 py-3 sm:px-7">
            <button type="button" onClick={() => go(at - 1)} disabled={at === 0} className="min-h-12 min-w-24 cursor-pointer border border-black px-4 text-[0.8125rem] font-medium tracking-[0.04em] uppercase transition-colors duration-200 hover:bg-black hover:text-white disabled:invisible">{say.back}</button>
            <p className="grow text-center text-sm text-muted tabular-nums">{number} / {total}</p>
            <button type="button" onClick={() => go(at + 1)} className="min-h-12 min-w-24 cursor-pointer border border-black bg-black px-4 text-[0.8125rem] font-medium tracking-[0.04em] text-white uppercase transition-colors duration-200 hover:bg-white hover:text-black sm:min-w-40">{at === total - 1 ? say.finish : say.next}</button>
          </div>
        </nav>
      )}
    </div>
  );
}

function ScreenBody({ screen, locale, tools }: { screen: Screen; locale: Locale; tools: Props["tools"] }) {
  switch (screen.kind) {
    case "read":
      return (
        <>
          {screen.points && (
            <ul className="mt-4 grid border-b border-line text-[1.0625rem] leading-snug">
              {screen.points.map((p) => (
                <li key={p} className="flex gap-3 border-t border-line py-2.5">
                  <span aria-hidden="true" className="mt-[0.45em] size-2 shrink-0 bg-black" />
                  {p}
                </li>
              ))}
            </ul>
          )}
          {screen.terms && (
            <dl className="mt-4 border-b border-line">
              {screen.terms.map(([term, meaning]) => (
                <div key={term} className="border-t border-line py-3">
                  <dt className="text-[1.0625rem] font-semibold">{term}</dt>
                  <dd className="mt-0.5 leading-relaxed">{meaning}</dd>
                </div>
              ))}
            </dl>
          )}
          {screen.remember && (
            <div className="mt-5 bg-paper px-4 py-3.5">
              <p className="text-sm font-semibold">{ui[locale].remember}</p>
              <p className="mt-0.5 text-[1.0625rem] leading-relaxed">{screen.remember}</p>
            </div>
          )}
        </>
      );
    case "recap":
      return (
        <ol className="mt-2 border-b border-line">
          {screen.points.map((p, i) => (
            <li key={p} className="flex gap-4 border-t border-line py-4 text-lg leading-snug">
              <span aria-hidden="true" className="w-6 shrink-0 text-2xl leading-none font-semibold tabular-nums">{i + 1}</span>
              {p}
            </li>
          ))}
        </ol>
      );
    case "cards":
      return <ToolCards locale={locale} names={screen.tools} tools={tools} />;
    case "match":
      return <ToolMatch locale={locale} names={screen.tools} tools={tools} />;
    default:
      return <Choices locale={locale} choices={screen.choices} />;
  }
}
