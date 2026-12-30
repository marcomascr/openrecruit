import "server-only";
import type { Place } from "./application";
import data from "./data/zips.json";
import { isStateCode } from "./licensing";

/** The city and state for a 5-digit ZIP code, or null if it isn't in the list. See scripts/build-zips.py. */
export function lookupZip(zip: string): Place | null {
  const entries = (data as Record<string, string>)[zip.slice(0, 3)]?.split("|") ?? [];
  const end = zip.slice(3);
  for (const entry of entries) {
    const [place, ends] = entry.split(":");
    for (let i = 0; i < ends.length; i += 2) {
      if (ends.slice(i, i + 2) !== end) continue;
      const state = place.slice(0, 2);
      return isStateCode(state) ? { city: place.slice(2), state } : null;
    }
  }
  return null;
}
