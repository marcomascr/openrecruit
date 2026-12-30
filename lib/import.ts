import { cleanEmail, type Application, type Place } from "./application";
import { formatPhone, phoneProblem } from "./contact";
import { formatName } from "./name";
import { isStateCode } from "./licensing";

/** Where a batch of resumes came from. */
export const importSources = { indeed: "Indeed", ziprecruiter: "ZipRecruiter", other: "Other" } as const;
export type ImportSource = keyof typeof importSources;
export const isImportSource = (value: unknown): value is ImportSource => typeof value === "string" && Object.hasOwn(importSources, value);

/** What the Import page sends for one person. */
export type ImportRow = { name: string; email: string; phone: string; zip: string; city: string; state: string };
export type ImportResult = { result: "added"; id: number } | { result: "known"; id: number } | { result: "problem"; message: string };

const clean = (value: unknown) => (typeof value === "string" ? value : "").replace(/[\p{C}\s]+/gu, " ").trim();

/** Checks one person. License, experience, and languages stay unknown, because a resume doesn't settle them. */
export function parseImport(row: Partial<Record<keyof ImportRow, unknown>>, lookupZip: (zip: string) => Place | null): { data: Application } | { problem: string } {
  const name = formatName(clean(row.name));
  if (!name || name.length > 120) return { problem: "Needs a name." };
  const email = cleanEmail(clean(row.email));
  if (!email) return { problem: "Needs a valid email." };
  const phone = formatPhone(clean(row.phone));
  if (phoneProblem(phone)) return { problem: "Needs a valid phone number." };
  const zip = clean(row.zip) || null;
  if (zip && !/^\d{5}$/.test(zip)) return { problem: "The ZIP code needs 5 digits." };
  const state = clean(row.state);
  const place = (zip && lookupZip(zip)) || (isStateCode(state) ? { city: clean(row.city).slice(0, 80) || null, state } : null);
  if (!place) return { problem: "Needs a ZIP code or a state." };
  return { data: { name, email, phone, zip, ...place, languages: null, licensed: null, licenseNumber: null, yearsExperience: null } };
}

