import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { hex, isAdmin, readSession, roles, sha256, type Role } from "./session";

export type { Role };

/**
 * Passwordless sign-in for applicants and for admins. See isAdmin in session.ts.
 * KV holds two kinds of short-lived record. Admin keys have their own prefix, so
 * neither a code nor a session for one role ever works for the other.
 *   login:<challenge id>    { email, codeHash, known }   10 minutes
 *   session:<token hash>    { email }                    see sessionTtl in session.ts, or no end for the Mac app
 * Exact counts for sends and guesses live in D1, because KV has no atomic increment.
 */
export const CODE_MINUTES = 10;
const CODE_TTL = CODE_MINUTES * 60;
const MAX_GUESSES = 5;
const TEN_YEARS = 10 * 365 * 24 * 60 * 60;
const MAX_CODES_PER_HOUR = 5;

type Challenge = { email: string; codeHash: string; known: boolean };

export const cookieOptions = (path: string, maxAge: number) =>
  ({ httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path, maxAge }) as const;

export const randomToken = () => hex(crypto.getRandomValues(new Uint8Array(32)));

function randomCode() {
  const limit = 4_294_000_000; // Largest multiple of 1,000,000 below 2^32, so every code is equally likely.
  let n: number;
  do n = crypto.getRandomValues(new Uint32Array(1))[0];
  while (n >= limit);
  return String(n % 1_000_000).padStart(6, "0");
}

/** Adds one to a counter and returns the new value. An expired counter starts again at 1. */
async function bump(db: CloudflareEnv["DB"], key: string, ttl: number) {
  const now = Math.floor(Date.now() / 1000);
  const [, row] = await db.batch<{ count: number }>([
    db.prepare("DELETE FROM login_counters WHERE expires_at <= ?").bind(now),
    db
      .prepare("INSERT INTO login_counters (key, count, expires_at) VALUES (?, 1, ?) ON CONFLICT (key) DO UPDATE SET count = count + 1 RETURNING count")
      .bind(key, now + ttl),
  ]);
  return row.results[0].count;
}

/** True the first time only. */
export const countOnce = async (db: CloudflareEnv["DB"], key: string, ttl: number) => (await bump(db, key, ttl)) === 1;

/** Starts a sign-in. `code` is null when the address can't sign in; callers must not reveal that. */
export async function startLogin(role: Role, email: string): Promise<{ limited: true } | { limited: false; code: string | null }> {
  const { env } = getCloudflareContext();
  const { prefix, loginCookie, path } = roles[role];
  if ((await bump(env.DB, `${prefix}send:${email}`, 3600)) > MAX_CODES_PER_HOUR) return { limited: true };

  const known =
    role === "admin"
      ? await isAdmin(env, email)
      : (await env.DB.prepare("SELECT 1 FROM applications WHERE email = ? LIMIT 1").bind(email).first()) !== null;
  const id = randomToken();
  const code = randomCode();
  const challenge: Challenge = { email, codeHash: await sha256(`${id}:${code}`), known };
  await env.AUTH.put(`${prefix}login:${id}`, JSON.stringify(challenge), { expirationTtl: CODE_TTL });
  (await cookies()).set(loginCookie, id, cookieOptions(path, CODE_TTL));
  return { limited: false, code: known ? code : null };
}

export async function finishLogin(role: Role, code: string, stay = false): Promise<"ok" | "wrong" | "expired"> {
  const { env } = getCloudflareContext();
  const { prefix, loginCookie, path } = roles[role];
  const jar = await cookies();
  const id = jar.get(loginCookie)?.value;
  const key = `${prefix}login:${id}`;
  const challenge = id ? await env.AUTH.get<Challenge>(key, "json") : null;
  if (!id || !challenge) return "expired";

  if ((await bump(env.DB, `guess:${id}`, CODE_TTL)) > MAX_GUESSES) {
    await env.AUTH.delete(key);
    return "expired";
  }
  if (!challenge.known || (await sha256(`${id}:${code}`)) !== challenge.codeHash) return "wrong";

  await openSession(role, challenge.email, stay);
  await env.AUTH.delete(key);
  jar.delete({ name: loginCookie, path });
  return "ok";
}

/**
 * Signs this browser in. Only call it once the person has proved who they are.
 * `stay` is for the Mac app, which keeps its session in the Keychain. It lasts until they sign out, or stop being an admin.
 */
export async function openSession(role: Role, email: string, stay = false) {
  const { prefix, sessionCookie, path, sessionTtl } = roles[role];
  const token = randomToken();
  await getCloudflareContext().env.AUTH.put(`${prefix}session:${await sha256(token)}`, JSON.stringify({ email }), stay ? undefined : { expirationTtl: sessionTtl });
  (await cookies()).set(sessionCookie, token, cookieOptions(path, stay ? TEN_YEARS : sessionTtl));
}

/** The verified email address of whoever is signed in with this role, or null. */
export async function getSessionEmail(role: Role = "applicant") {
  const token = (await cookies()).get(roles[role].sessionCookie)?.value;
  return readSession(getCloudflareContext().env, role, token);
}

/** Every admin page, action, and route must call this first. */
export async function requireAdmin() {
  return (await getSessionEmail("admin")) ?? redirect("/admin/login");
}

export async function endSession(role: Role = "applicant") {
  const { prefix, sessionCookie, path } = roles[role];
  const jar = await cookies();
  const token = jar.get(sessionCookie)?.value;
  if (token) await getCloudflareContext().env.AUTH.delete(`${prefix}session:${await sha256(token)}`);
  jar.delete({ name: sessionCookie, path });
}
