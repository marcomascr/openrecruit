import "server-only";
import type { D1Database } from "@cloudflare/workers-types";
import type { Activity, Applicant } from "./applicants";
import { checkBody, findLicenses, latestCheck, licenseDigits, pickLicense, readCheck, TDLR } from "./tdlr";

/** Checks someone's saved license number and keeps the answer in their timeline. Null when there is no number to check. */
export async function checkLicenseOf(db: D1Database, person: Pick<Applicant, "id" | "name" | "licenseNumber">) {
  const digits = licenseDigits(person.licenseNumber);
  if (!digits) return null;
  const found = pickLicense(await findLicenses(digits), person.name);
  const body = checkBody(digits, found);
  // An "edit", so an automatic check doesn't count as having followed up with someone.
  const statements = [db.prepare("INSERT INTO activity (email, admin, kind, body) SELECT email, ?, 'edit', ? FROM applications WHERE id = ?").bind(TDLR, body, person.id)];
  // Matching people to jobs reads the kind of license from here.
  if (found?.names === "matches" && !/apprentice|journeyman|master/i.test(person.licenseNumber ?? "")) {
    statements.push(db.prepare("UPDATE applications SET license_number = ? WHERE id = ? AND license_number = ?").bind(`${digits} (${found.license.type})`.slice(0, 60), person.id, person.licenseNumber));
  }
  await db.batch(statements);
  return readCheck({ body, created_at: new Date().toISOString() });
}

/** After saving a new number. The person is already saved, so a problem here must not fail that. */
export const checkNewLicense = (db: D1Database, person: Parameters<typeof checkLicenseOf>[1] & Pick<Applicant, "state">) =>
  person.state === "TX" ? checkLicenseOf(db, person).catch((error) => console.error("Checking a license failed:", error)) : null;

/** What TDLR says about a number for this person, without saving anything. Null when it isn't a number. */
export async function lookUpLicense(name: string, number: string) {
  const digits = licenseDigits(number);
  return digits && readCheck({ body: checkBody(digits, pickLicense(await findLicenses(digits), name)), created_at: new Date().toISOString() });
}

/** Everyone in Texas with a license who could still be placed, with the newest check of the number they have now. */
export async function listLicenses(db: D1Database) {
  const [people, checks] = await db.batch([
    db.prepare("SELECT id, name, email, status, license_number FROM applications WHERE id IN (SELECT max(id) FROM applications GROUP BY email) AND state = 'TX' AND licensed = 1 AND status <> 'closed' ORDER BY name COLLATE NOCASE"),
    db.prepare("SELECT id, created_at, email, admin, kind, body FROM activity WHERE admin = ? AND kind = 'edit' ORDER BY created_at DESC, id DESC").bind(TDLR),
  ]);
  const byEmail = new Map<string, Activity[]>();
  for (const check of checks.results as (Activity & { email: string })[]) byEmail.set(check.email, [...(byEmail.get(check.email) ?? []), check]);
  return (people.results as { id: number; name: string; email: string; status: string; license_number: string | null }[]).map((p) => ({
    id: p.id,
    name: p.name,
    status: p.status,
    number: licenseDigits(p.license_number),
    check: latestCheck(byEmail.get(p.email) ?? [], p.license_number),
  }));
}
