// How applicants found us: what they say, and the campaign labels on the link they arrived by.

/** The answers offered to "How did you hear about us?", as admins see them. */
export const heardNames = { indeed: "Indeed", ziprecruiter: "ZipRecruiter", facebook: "Facebook", friend: "Friend or coworker", school: "School", flyer: "Flyer", other: "Other" } as const;
export type Heard = keyof typeof heardNames;
export const isHeard = (value: string): value is Heard => Object.hasOwn(heardNames, value);

export type Source = { heardFrom: Heard | null; utmSource: string | null; utmMedium: string | null; utmCampaign: string | null };

const utmKeys = ["utm_source", "utm_medium", "utm_campaign"] as const;
const MAX_UTM = 100;

/** Anyone can put anything in a link, so this drops invisible characters and limits the length. */
export function cleanUtm(value: unknown) {
  const text = String(value ?? "").slice(0, 1000).replace(/[\p{C}\s]+/gu, " ").trim();
  return Array.from(text).slice(0, MAX_UTM).join("").trim() || null;
}

export function parseSource(form: FormData): Source {
  const heard = String(form.get("heard") ?? "");
  const [utmSource, utmMedium, utmCampaign] = utmKeys.map((key) => cleanUtm(form.get(key)));
  return { heardFrom: isHeard(heard) ? heard : null, utmSource, utmMedium, utmCampaign };
}

/** The labels from their link, such as "facebook / paid / spring". Null when there were none. */
export const formatLink = (s: Source) => [s.utmSource, s.utmMedium, s.utmCampaign].filter(Boolean).join(" / ") || null;

/** For example "Facebook, link: fb / paid / spring". Null when nothing is known. */
export function formatSource(s: Source) {
  const link = formatLink(s);
  return [s.heardFrom && heardNames[s.heardFrom], link && `link: ${link}`].filter(Boolean).join(", ") || null;
}

const KEY = "source";

/** Keeps the labels from the address bar until the tab closes. A newer link replaces an older one. */
export function rememberSource() {
  const params = new URLSearchParams(window.location.search);
  const found = utmKeys.flatMap((key) => {
    const value = cleanUtm(params.get(key));
    return value ? [[key, value]] : [];
  });
  if (!found.length) return;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(found));
  } catch {
    // Storage is turned off. Applying still works, only without the labels.
  }
}

/** Adds the remembered labels to an application that is about to be sent. */
export function addSource(form: FormData) {
  try {
    const found: [string, string][] = JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
    for (const [key, value] of found) form.set(key, value);
  } catch {
    // Never let this stop someone from applying.
  }
}
