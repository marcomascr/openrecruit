import type { Need } from "./contractor";

type Person = {
  zip: string | null;
  state: string;
  /** Straight-line miles from the job. Null when we can't tell. */
  miles: number | null;
  licensed: boolean | null;
  licenseNumber: string | null;
  yearsExperience: number | null;
  availability: string | null;
  keywords: string[];
};

/** "ask" means the answer isn't known yet, so it is worth a call. */
export type Check = { answer: "yes" | "ask" | "no"; text: string };
export type Match = { group: "fits" | "ask" | "close" | null; checks: Check[]; matched: string[] };
export const groups = {
  fits: { title: "Fits", hint: "Meets everything you listed." },
  ask: { title: "Ask first", hint: "Nothing rules them out, but something isn’t known." },
  close: { title: "Close", hint: "Misses one thing you listed. Anything else in bold isn’t known yet." },
} as const;

const years = (n: number) => (n === 1 ? "1 year" : `${n} years`);

function place(need: Need, p: Person): Check & { far?: boolean } {
  const willMove = p.keywords.some((k) => /relocat/i.test(k));
  if (p.miles === null) {
    if (p.state === need.state || willMove) return { answer: "ask", text: willMove ? "Says they’ll relocate" : "ZIP code unknown" };
    return { answer: "no", text: "Another state", far: true };
  }
  const text = `${p.miles < 1 ? "Under 1 mile" : Math.round(p.miles) === 1 ? "1 mile" : `${Math.round(p.miles).toLocaleString("en-US")} miles`} away`;
  if (p.miles <= need.within) return { answer: "yes", text };
  return willMove ? { answer: "ask", text: `${text}, says they’ll relocate` } : { answer: "no", text, far: p.miles > need.within * 2 };
}

function license(need: Need, p: Person): Check | null {
  if (need.license === "none") return null;
  if (p.licensed === null) return { answer: "ask", text: "License unknown" };
  if (!p.licensed) return { answer: "no", text: "No license" };
  const type = p.licenseNumber ?? "";
  if (/apprentice/i.test(type)) return { answer: need.license === "any" ? "yes" : "no", text: "Apprentice license" };
  if (need.license === "any" || /journeyman|master/i.test(type)) return { answer: "yes", text: "Licensed" };
  return { answer: "ask", text: "Licensed, type unknown" };
}

function experience(need: Need, p: Person): Check | null {
  if (!need.years) return p.yearsExperience ? { answer: "yes", text: years(p.yearsExperience) } : null;
  if (p.yearsExperience === null) return { answer: "ask", text: "Experience unknown" };
  return { answer: p.yearsExperience >= need.years ? "yes" : "no", text: years(p.yearsExperience) };
}

/** Compares one person with what a company needs. Skills only change the order, because resumes leave a lot out. */
export function matchPerson(need: Need, p: Person): Match {
  const where = place(need, p);
  const found = [license(need, p), experience(need, p), p.availability === "unavailable" ? { answer: "no", text: "Said they’re unavailable" } : p.availability === "available" ? { answer: "yes", text: "Available" } : null];
  const checks = [{ answer: where.answer, text: where.text }, ...found.filter((c) => c !== null)] as Check[];
  const misses = checks.filter((c) => c.answer === "no").length + (where.far ? 1 : 0);
  const have = new Set(p.keywords.map((k) => k.toLowerCase()));
  return {
    group: misses > 1 ? null : misses ? "close" : checks.some((c) => c.answer === "ask") ? "ask" : "fits",
    checks,
    matched: need.keywords.filter((k) => have.has(k.toLowerCase())),
  };
}

/** Most skills first, then nearest, then most experienced. */
export const byBestMatch = <T extends Match & { miles: number | null; yearsExperience: number | null }>(a: T, b: T) =>
  b.matched.length - a.matched.length || (a.miles ?? 1e6) - (b.miles ?? 1e6) || (b.yearsExperience ?? 0) - (a.yearsExperience ?? 0);
