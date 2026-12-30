// What the admin pages, forms, and checks share about contractors.
import { cleanEmail, formatPlace, MAX_YEARS, type Place } from "./application";
import { formatPhone, phoneProblem } from "./contact";
import { cleanKeyword, distances } from "./filters";
import type { StateCode } from "./licensing";

export const stages = { lead: "Lead", talking: "Talking", client: "Client", paused: "Not now" } as const;
export type Stage = keyof typeof stages;
export const isStage = (value: unknown): value is Stage => typeof value === "string" && Object.hasOwn(stages, value);

/** What came of sending someone to a contractor. */
export const placementStages = { sent: "Sent", interviewed: "Interviewed", hired: "Hired", declined: "Turned Down" } as const;
export type PlacementStage = keyof typeof placementStages;
export const isPlacementStage = (value: unknown): value is PlacementStage => typeof value === "string" && Object.hasOwn(placementStages, value);

export const licenseNeeds = { none: "Not needed", any: "Any, including apprentice", full: "Journeyman or master" } as const;
export type LicenseNeed = keyof typeof licenseNeeds;

export type CompanyDetails = { name: string; contact: string | null; phone: string | null; email: string | null; zip: string | null; city: string | null; state: StateCode | null; work: string | null; stage: Stage; followUp: string | null };
export type Company = CompanyDetails & { id: number; createdAt: string };
export type NeedDetails = { title: string; openings: number; zip: string; city: string | null; state: StateCode; within: number; license: LicenseNeed; years: number; keywords: string[]; pay: string | null; starts: string | null; details: string | null };
export type Need = NeedDetails & { id: number; companyId: number; closedAt: string | null };

export type Field = {
  name: string;
  label: string;
  type?: "text" | "tel" | "email" | "number" | "date" | "select" | "textarea";
  value?: string;
  required?: boolean;
  hint?: string;
  options?: Record<string, string>;
  max?: number;
  wide?: boolean;
};
export type SaveResult = { saved?: true; message?: string; errors?: Record<string, string> };

const placeName = (p: { city: string | null; state: StateCode | null }) => (p.state ? formatPlace({ city: p.city, state: p.state }) : "");
export { placeName };

export const companyFields = (c?: Company): Field[] => [
  { name: "name", label: "Company", value: c?.name, required: true, max: 120, wide: true },
  { name: "contact", label: "Contact person", value: c?.contact ?? "", max: 120 },
  { name: "work", label: "Type of work", value: c?.work ?? "", max: 120, hint: "Such as commercial or solar" },
  { name: "phone", label: "Phone", type: "tel", value: c?.phone ?? "", max: 40 },
  { name: "email", label: "Email", type: "email", value: c?.email ?? "", max: 254 },
  { name: "zip", label: "ZIP code", value: c?.zip ?? "", max: 5 },
  { name: "stage", label: "Stage", type: "select", value: c?.stage ?? "lead", options: stages },
  { name: "followUp", label: "Follow up on", type: "date", value: c?.followUp ?? "" },
];

export const needFields = (n?: Need, c?: Company): Field[] => [
  { name: "title", label: "Job title", value: n?.title, required: true, max: 120, hint: "Such as electrician helper" },
  { name: "openings", label: "How many people", type: "number", value: String(n?.openings ?? 1), required: true, max: 999 },
  { name: "zip", label: "Job site ZIP code", value: n?.zip ?? c?.zip ?? "", required: true, max: 5 },
  { name: "within", label: "How far away", type: "select", value: String(n?.within ?? 50), options: Object.fromEntries(distances.map((d) => [d, `Within ${d} miles`])) },
  { name: "license", label: "Electrician license", type: "select", value: n?.license ?? "none", options: licenseNeeds },
  { name: "years", label: "Years of experience, at least", type: "number", value: String(n?.years ?? 0), required: true, max: MAX_YEARS },
  { name: "pay", label: "Pay", value: n?.pay ?? "", max: 120, hint: "Such as $20 to $24 an hour" },
  { name: "starts", label: "Start date", type: "date", value: n?.starts ?? "" },
  { name: "keywords", label: "Skills", value: n?.keywords.join(", ") ?? "", max: 600, wide: true, hint: "Separate with commas, such as conduit bending, OSHA 10. People with more of these come first." },
  { name: "details", label: "Other details", type: "textarea", value: n?.details ?? "", max: 2000, wide: true },
];

const reader = (form: FormData) => (name: string, max = 120) => {
  const value = form.get(name);
  return (typeof value === "string" ? value : "").replace(name === "details" ? /[^\P{C}\n]+/gu : /[\p{C}\s]+/gu, " ").trim().slice(0, max);
};
const isDay = (value: string) => /^20\d\d-\d\d-\d\d$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value);
const failed = (errors: Record<string, string>) => ({ errors });

type Lookup = (zip: string) => Place | null;

export function parseCompany(form: FormData, lookupZip: Lookup): { data: CompanyDetails } | { errors: Record<string, string> } {
  const text = reader(form);
  const errors: Record<string, string> = {};
  const name = text("name");
  if (!name) errors.name = "Enter the company’s name.";
  const phone = text("phone") ? formatPhone(text("phone")) : null;
  const phoneError = phone && phoneProblem(phone);
  if (phoneError) errors.phone = phoneError;
  const email = text("email", 254) ? cleanEmail(text("email", 254)) : null;
  if (text("email") && !email) errors.email = "Check the email address.";
  const zip = text("zip") || null;
  const place = zip && /^\d{5}$/.test(zip) ? lookupZip(zip) : null;
  if (zip && !place) errors.zip = "We couldn’t find that ZIP code.";
  const stage = text("stage");
  if (!isStage(stage)) errors.stage = "Choose a stage.";
  const followUp = text("followUp") || null;
  if (followUp && !isDay(followUp)) errors.followUp = "Check the date.";
  if (Object.keys(errors).length || !isStage(stage)) return failed(errors);
  return { data: { name, contact: text("contact") || null, phone, email, zip, city: place?.city ?? null, state: place?.state ?? null, work: text("work") || null, stage, followUp } };
}

export function parseNeed(form: FormData, lookupZip: Lookup): { data: NeedDetails } | { errors: Record<string, string> } {
  const text = reader(form);
  const errors: Record<string, string> = {};
  const whole = (name: string, min: number, max: number) => {
    const value = text(name);
    if (!/^\d+$/.test(value) || Number(value) < min || Number(value) > max) errors[name] = `Enter a whole number from ${min} to ${max}.`;
    return Number(value);
  };
  const title = text("title");
  if (!title) errors.title = "Enter a job title.";
  const openings = whole("openings", 1, 999);
  const years = whole("years", 0, MAX_YEARS);
  const zip = text("zip");
  const place = /^\d{5}$/.test(zip) ? lookupZip(zip) : null;
  if (!place) errors.zip = zip ? "We couldn’t find that ZIP code." : "Enter the ZIP code, so we can find people nearby.";
  const within = distances.find((d) => String(d) === text("within"));
  if (!within) errors.within = "Choose a distance.";
  const license = text("license");
  if (!Object.hasOwn(licenseNeeds, license)) errors.license = "Choose one.";
  const starts = text("starts") || null;
  if (starts && !isDay(starts)) errors.starts = "Check the date.";
  if (Object.keys(errors).length || !place || !within) return failed(errors);
  const keywords = [...new Map(text("keywords", 600).split(",").map(cleanKeyword).filter(Boolean).map((k) => [k.toLowerCase(), k])).values()].slice(0, 20);
  return { data: { title, openings, zip, ...place, within, license: license as LicenseNeed, years, keywords, pay: text("pay") || null, starts, details: text("details", 2000) || null } };
}
