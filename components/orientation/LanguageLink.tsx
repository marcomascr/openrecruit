"use client";

import { ui } from "@/content/orientation/ui";
import type { Locale } from "@/lib/text";

/** Opens the same page in the other language. Progress is kept by screen, so nobody loses their place. */
export function LanguageLink({ locale, path = "" }: { locale: Locale; path?: string }) {
  const { other } = ui[locale];
  return (
    <a
      href={`${ui[other.locale].path}${path}`}
      lang={other.locale}
      hrefLang={other.locale}
      onClick={() => {
        document.cookie = `day_one_language=${other.locale}; path=/; max-age=${180 * 24 * 60 * 60}; samesite=lax`;
      }}
      className="inline-flex min-h-11 items-center px-2 text-sm underline underline-offset-4"
    >
      {other.label}
    </a>
  );
}
