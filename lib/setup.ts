import "server-only";
import type { SiteDetails } from "./settings";
import { listedAdmins, sha256 } from "./session";

/** Short codes could be guessed, so the site refuses to work with one. */
export const MIN_CODE = 16;

export const setupCodeState = (env: Pick<CloudflareEnv, "SETUP_CODE">) => {
  const code = env.SETUP_CODE?.trim() ?? "";
  return !code ? "missing" : code.length < MIN_CODE ? "short" : "ready";
};

/** Compares hashes, so the time it takes says nothing about the code. */
export async function isSetupCode(env: Pick<CloudflareEnv, "SETUP_CODE">, given: string) {
  return setupCodeState(env) === "ready" && (await sha256(given.trim())) === (await sha256(env.SETUP_CODE!.trim()));
}

/** The first admin, whom the setup code signs in. Null before setup. */
export async function getOwner(env: Pick<CloudflareEnv, "DB" | "ADMIN_EMAILS">) {
  const first = await env.DB.prepare("SELECT email FROM admins ORDER BY created_at, email LIMIT 1").first<{ email: string }>();
  return first?.email ?? listedAdmins(env)[0] ?? null;
}

/** Makes the first admin and saves the business, both or neither. False when someone else got there first. */
export async function createOwner(DB: CloudflareEnv["DB"], email: string, details: SiteDetails) {
  const [added] = await DB.batch([
    DB.prepare("INSERT INTO admins (email) SELECT ? WHERE NOT EXISTS (SELECT 1 FROM admins)").bind(email),
    // Never replaces what is saved, so a second visitor can't change anything.
    ...Object.entries(details).map(([key, value]) => DB.prepare("INSERT INTO settings (key, value) SELECT ?, ? WHERE NOT EXISTS (SELECT 1 FROM settings WHERE key = ?)").bind(key, value, key)),
  ]);
  return added.meta.changes === 1;
}
