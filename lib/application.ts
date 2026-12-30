import { emailProblem, formatPhone, normalizeEmail, phoneProblem } from "./contact";
import { formatYears } from "./format";
import { formatName } from "./name";
import { isStateCode, licensing, type StateCode } from "./licensing";
import { text as wording, type Locale } from "./text";

export type Place = { city: string | null; state: StateCode };

export const languageNames = { en: "English", es: "Spanish" } as const;
export type Language = keyof typeof languageNames;
export const isLanguage = (value: string): value is Language => Object.hasOwn(languageNames, value);
export type Languages = "en" | "es" | "en,es";

/** For example "English and Spanish". */
export const formatLanguages = (languages: Languages | null) =>
  languages ? languages.split(",").filter(isLanguage).map((l) => languageNames[l]).join(" and ") : "Not given";

export type Application = Place & {
  name: string;
  email: string;
  phone: string;
  /** Null for people who applied before the form asked for it. */
  zip: string | null;
  /** Null for people who applied before the form asked for it. */
  languages: Languages | null;
  /** Null when an admin added them and doesn't know yet. */
  licensed: boolean | null;
  licenseNumber: string | null;
  /** Null for people who applied before the form asked everyone for it. Zero is a real answer. */
  yearsExperience: number | null;
};

export const statuses = { new: "New", contacted: "Contacted", qualified: "Qualified", placed: "Placed", closed: "Not a Fit" } as const;
export type Status = keyof typeof statuses;
export const isStatus = (value: string): value is Status => Object.hasOwn(statuses, value);

export type Field = "name" | "email" | "phone" | "zip" | "state" | "languages" | "licensed" | "years" | "licenseNumber";
export type FieldErrors = Partial<Record<Field, string>>;

/**
 * Names each answer that needs fixing. A page left open since before a question was added
 * can't highlight it, so the message has to say what is missing.
 */
export function rejected(errors: FieldErrors, locale: Locale = "en"): FormResult {
  const { fields, fix } = wording[locale].errors;
  const names = (Object.keys(fields) as Field[]).filter((f) => errors[f]).map((f) => fields[f]);
  return { errors, message: fix(names.join(", ")) };
}

/** What a form action reports back to the form. */
export type FormResult = { errors?: FieldErrors; message?: string; saved?: boolean };

export const MAX_YEARS = 60;

/** The address in the form it is stored in. Null when it isn't an email address. */
export function cleanEmail(value: unknown) {
  const email = normalizeEmail(String(value ?? ""));
  return emailProblem(email) ? null : email;
}

/** Checks a submitted form. Pass `saved` when editing, so answers we never asked for can stay empty. */
export function parseApplication(
  form: FormData,
  lookupZip: (zip: string) => Place | null,
  saved?: Application,
  locale: Locale = "en",
  /** Admins may not know about a license yet. */
  allowUnknown = false,
): { data: Application } | { errors: FieldErrors } {
  const text = (key: Field) => String(form.get(key) ?? "").replace(/\s+/g, " ").trim();
  const errors: FieldErrors = {};
  const say = wording[locale].errors;

  const name = formatName(text("name"));
  if (!name || name.length > 120) errors.name = say.name;

  const email = cleanEmail(form.get("email"));
  if (!email) errors.email = emailProblem(String(form.get("email") ?? ""), locale) ?? undefined;

  const phone = formatPhone(text("phone"));
  const phoneError = phoneProblem(phone, locale);
  if (phoneError) errors.phone = phoneError;

  const zipText = text("zip");
  const zip = zipText.match(/^(\d{5})(-?\d{4})?$/)?.[1] ?? null;
  let place: Place | null = null;
  if (zip) {
    // The ZIP code decides. A chosen state only counts when the ZIP code isn't in our list.
    const state = text("state");
    place = lookupZip(zip) ?? (isStateCode(state) ? { city: null, state } : null);
    if (!place) errors.state = say.state;
  } else if (!zipText && saved && !saved.zip) {
    place = { city: saved.city, state: saved.state };
  } else {
    errors.zip = say.zip;
  }

  const spoken = form.getAll("languages").map(String);
  const languages = (Object.keys(languageNames).filter((l) => spoken.includes(l)).join(",") || null) as Languages | null;
  if (!languages && !(saved && !saved.languages)) errors.languages = say.languages;

  const licensedAnswer = text("licensed");
  if (licensedAnswer !== "yes" && licensedAnswer !== "no" && !(allowUnknown && licensedAnswer === "unknown")) errors.licensed = say.licensed;
  const licensed = licensedAnswer === "unknown" ? null : licensedAnswer === "yes";

  const licenseNumber = (licensed && text("licenseNumber")) || null;
  if (licenseNumber && licenseNumber.length > 60) errors.licenseNumber = say.licenseNumber;

  const years = text("years");
  let yearsExperience: number | null = null;
  if (years || licensed || !saved || saved.yearsExperience !== null) {
    yearsExperience = Number(years);
    if (!/^\d+$/.test(years) || yearsExperience > MAX_YEARS) errors.years = say.years(MAX_YEARS);
  }

  if (Object.keys(errors).length || !email || !place) return { errors };
  return { data: { name, email, phone, zip, ...place, languages, licensed, licenseNumber, yearsExperience } };
}

/** For example "Houston, Texas", or just "Texas" when the city isn't known. */
export const formatPlace = ({ city, state }: Place) => (city ? `${city}, ${licensing[state].name}` : licensing[state].name);

export const formatLicensed = (licensed: boolean | null) => (licensed === null ? "Unknown" : licensed ? "Yes" : "No");

export const formatExperience = (years: number | null) => (years === null ? "Not asked" : formatYears(years));

/** For example "no license, 5 years of experience". */
export const summarize = ({ licensed, yearsExperience: years }: Application) =>
  `${licensed ? "licensed" : licensed === null ? "license unknown" : "no license"}, ${years === null ? "experience not asked" : `${formatYears(years)} of experience`}`;

/** A readable list of what changed, such as "Phone: 555-0100 to 555-0199". Empty when nothing did. */
export function describeChanges(before: Application, after: Application) {
  const license = (a: Application) => formatLicensed(a.licensed);
  const rows: [string, string | number, string | number][] = [
    ["Name", before.name, after.name],
    ["Email", before.email, after.email],
    // Formatted, so tidying up an older number doesn't count as a change.
    ["Phone", formatPhone(before.phone), after.phone],
    ["ZIP code", before.zip ?? "none", after.zip ?? "none"],
    ["Location", formatPlace(before), formatPlace(after)],
    ["Languages", formatLanguages(before.languages), formatLanguages(after.languages)],
    ["License", license(before), license(after)],
    ["License number", before.licenseNumber ?? "none", after.licenseNumber ?? "none"],
    ["Years of experience", before.yearsExperience ?? "not asked", after.yearsExperience ?? "not asked"],
  ];
  return rows.filter(([, a, b]) => a !== b).map(([label, a, b]) => `${label}: ${a} to ${b}`).join("\n");
}

export const availabilityNames = { available: "Available", unavailable: "Unavailable", unclear: "Unclear" } as const;
