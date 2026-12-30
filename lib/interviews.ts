import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { sha256 } from "./session";
import { isToken, LINK_DAYS, newToken } from "./video";

/**
 * Private video interview links. KV remembers which link belongs to which candidate, and the room itself is a VideoRoom in worker/index.ts.
 * Both forget the link after LINK_DAYS without use.
 */
const TTL = LINK_DAYS * 24 * 60 * 60;
const keyOf = async (email: string) => `interview:${await sha256(email)}`;

// `next dev` can't run Durable Objects.
export const hostsVideo = process.env.NODE_ENV !== "development";

/** The candidate's link, made if they have none. `fresh` stops the old one and makes another. */
export async function interviewLink(person: { id: number; email: string }, spanish: boolean, fresh = false) {
  const { AUTH, VIDEO_ROOM } = getCloudflareContext().env;
  const key = await keyOf(person.email);
  const before = await AUTH.get(key);
  let token = isToken(before) ? before : null;
  if (token && fresh) {
    await VIDEO_ROOM.getByName(token).remove();
    token = null;
  }
  token ??= newToken();
  const until = Date.now() + TTL * 1000;
  await VIDEO_ROOM.getByName(token).open(person.id, spanish ? "es" : "en", until);
  await AUTH.put(key, token, { expirationTtl: TTL });
  return { token, until: new Date(until).toISOString() };
}

/** Lets one window of the Mac app in as the interviewer. An older window stops working. */
export const hostKey = (token: string) => getCloudflareContext().env.VIDEO_ROOM.getByName(token).hostKey();

/** What the candidate's page needs to know, or null when the link is wrong or too old. */
export async function interviewInfo(token: string) {
  if (!hostsVideo || !isToken(token)) return null;
  return getCloudflareContext().env.VIDEO_ROOM.getByName(token).info();
}

export async function forgetInterview(env: CloudflareEnv, email: string) {
  const key = await keyOf(email);
  const token = await env.AUTH.get(key);
  if (!token) return;
  if (hostsVideo && isToken(token)) await env.VIDEO_ROOM.getByName(token).remove();
  await env.AUTH.delete(key);
}

/** Keeps a link they already have working after their email address is corrected. */
export async function moveInterview(env: CloudflareEnv, from: string, to: string) {
  const old = await keyOf(from);
  const token = await env.AUTH.get(old);
  if (!token) return;
  await env.AUTH.put(await keyOf(to), token, { expirationTtl: TTL });
  await env.AUTH.delete(old);
}
