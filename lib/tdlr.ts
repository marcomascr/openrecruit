import type { Activity } from "./applicants";

/**
 * Looks up electrician licenses in the list the Texas Department of Licensing and Regulation publishes.
 * It is public and needs no key. Only the license number is sent, never anything else about the person.
 * https://data.texas.gov/dataset/TDLR-All-Licenses/7358-krk7
 */
const LIST = "https://data.texas.gov/resource/7358-krk7.json";

/** Who a check is saved as in the timeline. */
export const TDLR = "TDLR";

export type License = { type: string; name: string; /** Such as 2027-10-15. */ expires: string | null };
export type NameCheck = "matches" | "partly" | "different";
/** `good` means active and in their name. */
export type LicenseCheck = { number: string; good: boolean; summary: string; type: string | null; name: string | null; expires: string | null; at: string };

/** The number in what was typed, such as 870745 from "870745 (Texas apprentice)". Null when there isn't exactly one. */
export function licenseDigits(text: string | null) {
  const found = (text ?? "").match(/(?<!\d)\d{3,8}(?!\d)/g);
  return found?.length === 1 ? found[0].replace(/^0+/, "") || null : null;
}

type Row = Partial<Record<"license_type" | "business_name" | "owner_name" | "license_expiration_date_mmddccyy", string>>;

export function readRow(row: Row): License {
  const [, month, day, year] = row.license_expiration_date_mmddccyy?.match(/^(\d\d)\/(\d\d)\/(\d{4})$/) ?? [];
  const clean = (text = "") => text.replace(/\s+/g, " ").trim().slice(0, 100);
  return { type: clean(row.license_type), name: clean(row.owner_name || row.business_name), expires: year ? `${year}-${month}-${day}` : null };
}

/** `digits` must come from licenseDigits, because it goes into the query. */
export async function findLicenses(digits: string): Promise<License[]> {
  if (!/^\d{1,8}$/.test(digits)) throw new Error("Not a license number");
  const query = new URLSearchParams({
    $select: "license_type,business_name,owner_name,license_expiration_date_mmddccyy",
    // Other trades use the same numbers, and electrical contractors are companies.
    $where: `license_number='${digits}' AND license_type like '%Electrician'`,
    $limit: "10",
  });
  const response = await fetch(`${LIST}?${query}`, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`TDLR's list responded ${response.status}`);
  return ((await response.json()) as Row[]).map(readRow);
}

const words = (name: string) => name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/['’.]/g, "").split(/[^a-z]+/).filter((w) => w && !/^(jr|sr|ii|iii|iv)$/.test(w));

/** TDLR writes names as "LAST, FIRST MIDDLE". People often leave out a middle or second last name. */
export function compareNames(ours: string, theirs: string): NameCheck {
  const have = new Set(words(ours));
  const [last, first = ""] = theirs.split(",");
  const lastFound = words(last).some((w) => have.has(w));
  const firstFound = words(first).some((w) => w.length > 1 && have.has(w));
  return lastFound && firstFound ? "matches" : lastFound || firstFound ? "partly" : "different";
}

const order: NameCheck[] = ["matches", "partly", "different"];

/** The license that looks most like theirs. A number can belong to more than one kind of license. */
export function pickLicense(licenses: License[], name: string) {
  return licenses
    .map((license) => ({ license, names: compareNames(name, license.name) }))
    .sort((a, b) => order.indexOf(a.names) - order.indexOf(b.names) || (b.license.expires ?? "").localeCompare(a.license.expires ?? ""))[0] ?? null;
}

/** What the timeline keeps. It holds facts, so the words can say "expired" later without checking again. */
export const checkBody = (digits: string, found: ReturnType<typeof pickLicense>) =>
  [`Number: ${digits}`, ...(found ? [`Type: ${found.license.type}`, `Name: ${found.license.name}`, `Name check: ${found.names}`, `Expires: ${found.license.expires ?? "not given"}`] : ["Result: not found"])].join("\n");

const formatDay = (day: string) => new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(day));
const todayInTexas = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(new Date());

export function readCheck({ body, created_at: at }: Pick<Activity, "body" | "created_at">, today = todayInTexas()): LicenseCheck {
  const facts = new Map(body.split("\n").map((line) => [line.slice(0, line.indexOf(":")), line.slice(line.indexOf(":") + 2)]));
  const number = facts.get("Number") ?? "";
  const type = facts.get("Type") ?? null;
  const name = facts.get("Name") ?? null;
  const expires = /^\d{4}-\d\d-\d\d$/.test(facts.get("Expires") ?? "") ? facts.get("Expires")! : null;
  const base = { number, type, name, expires, at };
  if (!type) return { ...base, good: false, summary: `${number} isn’t on TDLR’s list of electricians. Check the number. A new license can take a few days to appear.` };
  const names = facts.get("Name check");
  if (names === "different") return { ...base, good: false, summary: `${number} belongs to someone else: ${name}. Check the number.` };
  const active = !!expires && expires >= today;
  const status = !expires ? "TDLR gives no expiration date" : active ? `Active until ${formatDay(expires)}` : `Expired ${formatDay(expires)}`;
  return { ...base, good: active && names === "matches", summary: `${type}. ${status}. ${names === "matches" ? "The name matches." : `The name is a little different: ${name}.`}` };
}

/** The newest check of the number they have now. `activity` is newest first. */
export function latestCheck(activity: Activity[], licenseNumber: string | null) {
  const digits = licenseDigits(licenseNumber);
  const found = digits && activity.find((a) => a.admin === TDLR && a.kind === "edit" && a.body.startsWith(`Number: ${digits}\n`));
  return found ? readCheck(found) : null;
}
