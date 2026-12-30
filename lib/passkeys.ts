import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { cookies, headers } from "next/headers";
import { cookieOptions, countOnce, openSession, randomToken } from "./auth";
import { isAdmin } from "./session";
import { loadSite } from "./settings";

/**
 * Passkeys are a second way into the same admin session. Emailed codes and the setup code work too.
 * KV holds `admin-passkey:<id>` { challenge, email } for 5 minutes. `email` is null when signing in,
 * and set when adding, so an answer to one kind of request never works for the other.
 */
const COOKIE = "admin_passkey";
const TTL = 5 * 60;
const MAX_PASSKEYS = 10;

type Pending = { challenge: string; email: string | null };
type Row = { id: string; email: string; public_key: string; counter: number; transports: string };
export type Passkey = { id: string; name: string; created_at: string; last_used_at: string | null };

const encode = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
const decode = (text: string) => Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));

/** Browsers tie a passkey to the address it was made on. Cloudflare only sends us hosts that are ours. */
async function place() {
  const host = (await headers()).get("host") ?? "localhost:3000";
  const { hostname } = new URL(`https://${host}`);
  return { rpID: hostname, origin: `${hostname === "localhost" ? "http" : "https"}://${host}` };
}

async function remember(pending: Pending) {
  const id = randomToken();
  await getCloudflareContext().env.AUTH.put(`admin-passkey:${id}`, JSON.stringify(pending), { expirationTtl: TTL });
  (await cookies()).set(COOKIE, id, cookieOptions("/admin", TTL));
}

/** What this browser was asked to sign. Works once. */
async function recall(): Promise<Pending | null> {
  const { env } = getCloudflareContext();
  const jar = await cookies();
  const id = jar.get(COOKIE)?.value;
  if (!id) return null;
  jar.delete({ name: COOKIE, path: "/admin" });
  const pending = await env.AUTH.get<Pending>(`admin-passkey:${id}`, "json");
  if (!pending || !(await countOnce(env.DB, `passkey:${id}`, TTL))) return null;
  await env.AUTH.delete(`admin-passkey:${id}`);
  return pending;
}

export async function listPasskeys(email: string) {
  const { results } = await getCloudflareContext()
    .env.DB.prepare("SELECT id, name, created_at, last_used_at FROM passkeys WHERE email = ? ORDER BY created_at DESC")
    .bind(email)
    .all<Passkey>();
  return results;
}

/** Null when this admin already has as many as they may. */
export async function startAdding(email: string) {
  const { results } = await getCloudflareContext().env.DB.prepare("SELECT id, transports FROM passkeys WHERE email = ?").bind(email).all<Row>();
  if (results.length >= MAX_PASSKEYS) return null;
  const options = await generateRegistrationOptions({
    rpName: `${(await loadSite(getCloudflareContext().env)).name} Admin`,
    rpID: (await place()).rpID,
    userName: email,
    userID: new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(email))),
    excludeCredentials: results.map((r) => ({ id: r.id, transports: JSON.parse(r.transports) })),
    // Kept on the device, and unlocked with a face, fingerprint, or PIN every time.
    authenticatorSelection: { residentKey: "required", userVerification: "required" },
  });
  await remember({ challenge: options.challenge, email });
  return options;
}

export async function finishAdding(email: string, name: string, response: RegistrationResponseJSON) {
  const pending = await recall();
  if (pending?.email !== email) return false;
  const { rpID, origin } = await place();
  const { verified, registrationInfo } = await verifyRegistrationResponse({ response, expectedChallenge: pending.challenge, expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: true });
  if (!verified) return false;
  const { id, publicKey, counter, transports } = registrationInfo.credential;
  await getCloudflareContext()
    .env.DB.prepare("INSERT INTO passkeys (id, email, public_key, counter, transports, name) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(id, email, encode(publicKey), counter, JSON.stringify(transports ?? []), name)
    .run();
  return true;
}

export async function removePasskey(email: string, id: string) {
  await getCloudflareContext().env.DB.prepare("DELETE FROM passkeys WHERE id = ? AND email = ?").bind(id, email).run();
}

/** Asks for any passkey this device has for the site, so there is no email to type. */
export async function startPasskeySignIn() {
  const options = await generateAuthenticationOptions({ rpID: (await place()).rpID, userVerification: "required" });
  await remember({ challenge: options.challenge, email: null });
  return options;
}

export async function finishPasskeySignIn(response: AuthenticationResponseJSON): Promise<boolean> {
  const { env } = getCloudflareContext();
  const pending = await recall();
  if (!pending || pending.email !== null) return false;
  const row = await env.DB.prepare("SELECT * FROM passkeys WHERE id = ?").bind(String(response.id)).first<Row>();
  if (!row || !(await isAdmin(env, row.email))) return false;
  const { rpID, origin } = await place();
  const { verified, authenticationInfo } = await verifyAuthenticationResponse({
    response,
    expectedChallenge: pending.challenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: true,
    credential: { id: row.id, publicKey: decode(row.public_key), counter: row.counter, transports: JSON.parse(row.transports) },
  });
  if (!verified) return false;
  await env.DB.prepare("UPDATE passkeys SET counter = ?, last_used_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE id = ?").bind(authenticationInfo.newCounter, row.id).run();
  await openSession("admin", row.email);
  return true;
}
