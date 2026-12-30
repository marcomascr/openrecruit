"use client";

import { useEffect } from "react";
import { saveProgress } from "@/app/(orientation)/actions";
import type { SectionId } from "@/content/orientation/types";
import type { Locale } from "@/lib/text";
import type { Account } from "./OrientationPages";
import { save } from "./progress";

/** Brings a signed-in applicant's saved progress to this device, and sends anything they finished before signing in. */
export function useAccount(account: Account | null, locale: Locale) {
  const key = account?.key;
  const known = JSON.stringify(account?.done ?? {});
  useEffect(() => {
    if (!key) return;
    const theirs = JSON.parse(known) as Account["done"];
    save((saved) => {
      // Progress from another account on this phone isn't theirs.
      const mine = !saved.account || saved.account === key ? saved : { done: {}, at: {} };
      const unsent = (Object.keys(mine.done) as SectionId[]).filter((id) => !theirs[id]);
      if (unsent.length) saveProgress(locale, unsent).catch(() => {}); // Tried again on the next visit
      return { ...mine, done: { ...mine.done, ...theirs }, account: key };
    });
  }, [key, known, locale]);
}
