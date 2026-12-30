import "server-only";
import type { D1Database } from "@cloudflare/workers-types";
import { summarizeCalls, type CallSummary, type LoggedCall } from "./call-log";
import type { Line } from "./calls";
import { e164, phoneKey } from "./contact";
import { PLAIN_PHONE } from "./filters";
import { callEvents, type CallEvent, type LiveCall } from "./live-call";
import { loadSite } from "./settings";
import { groupTexts, type QuoText } from "./texts";

// Quo's API: https://www.quo.com/docs/2026-03-30/introduction
const VERSION = "2026-03-30";
const WEBHOOK_KEY = "quo-webhook"; // In KV: { id, key }
const EVENT = "call.transcript.completed";
const TEXT = "message.received";
const EVENTS = [EVENT, TEXT, ...callEvents];
const MAX_AGE_SECONDS = 5 * 60;

type Speech = { content: string; identifier: string | null; actorId?: string | null; userId?: string | null };
type Transcript = { status: string; startTime: string; duration: number; dialogue: Speech[] | null };
type Call = { id: string; createdAt: string; duration: number; status: string };

/** A problem worth showing to the admin as it is. */
export class QuoError extends Error {}

async function request<T>(env: CloudflareEnv, path: string, init?: { method: string; body?: unknown }): Promise<T> {
  if (!env.QUO_API_KEY) throw new QuoError("Quo isn’t connected yet. Add your API key first.");
  const response = await fetch(`${env.QUO_API_URL ?? "https://api.quo.com"}${path}`, {
    method: init?.method ?? "GET",
    headers: { Authorization: env.QUO_API_KEY, "Quo-Api-Version": VERSION, "Content-Type": "application/json" },
    body: init?.body ? JSON.stringify(init.body) : undefined,
    signal: AbortSignal.timeout(15_000),
  });
  if (response.ok) return (response.status === 204 ? null : await response.json()) as T;
  console.error(`Quo responded ${response.status} to ${path.split("?")[0]}:`, (await response.text()).slice(0, 500));
  if (response.status === 401) throw new QuoError("Quo didn’t accept the API key. Check it and try again.");
  if (response.status === 403) throw new QuoError("Your Quo plan or API key doesn’t allow this. Transcripts need the Business or Scale plan.");
  if (response.status === 429) throw new QuoError("Quo is getting too many requests. Wait a minute and try again.");
  throw new QuoError("Quo couldn’t complete that. Try again in a minute.");
}

/** Quo gives a user id to people in your workspace, and only a phone number to everyone else. */
function toLines(speech: Speech[], phone: string): Line[] {
  return speech
    .filter((s) => s.content?.trim())
    .map((s) => ({
      speaker: s.actorId || s.userId ? "recruiter" : !s.identifier ? "unknown" : phoneKey(s.identifier) === phone ? "applicant" : "recruiter",
      text: s.content.trim(),
    }));
}

/** Every finished transcript of a call. One that was paused and resumed has several. */
async function getTranscripts(env: CloudflareEnv, callId: string) {
  const { data } = await request<{ data: Transcript[] }>(env, `/calls/${encodeURIComponent(callId)}/transcripts?limit=50`);
  return data.filter((t) => t.status === "completed" && t.dialogue?.length);
}

/** Saves a call under each applicant with this number, and returns how many it was new for. */
async function saveCall(db: D1Database, phone: string, call: { id: string; startedAt: string; duration: number; lines: Line[] }) {
  const { results } = await db
    .prepare(`SELECT DISTINCT email FROM applications WHERE ${PLAIN_PHONE} IN (?, ?)`)
    .bind(phone, `1${phone}`)
    .all<{ email: string }>();
  let added = 0;
  for (const { email } of results) {
    const known = await db.prepare("SELECT 1 FROM calls WHERE id = ? AND email = ?").bind(call.id, email).first();
    await db.batch([
      db
        .prepare("INSERT INTO calls (id, email, started_at, duration, lines) VALUES (?, ?, ?, ?, ?) ON CONFLICT (id, email) DO UPDATE SET availability = CASE WHEN lines = excluded.lines THEN availability END, lines = excluded.lines, duration = excluded.duration")
        .bind(call.id, email, call.startedAt, Math.round(call.duration), JSON.stringify(call.lines)),
      ...(known ? [] : [db.prepare("INSERT INTO activity (email, admin, kind, body) VALUES (?, 'Quo', 'note', 'Call transcript added.')").bind(email)]),
    ]);
    if (!known) added++;
  }
  return added;
}

/** Fetches this person's recent calls, for calls made before Quo was connected. */
export async function importCalls(env: CloudflareEnv, phone: string) {
  const { data } = await request<{ data: Call[] }>(env, `/calls?participant=${encodeURIComponent(e164(phone))}&limit=20`);
  let added = 0;
  for (const call of data.filter((c) => c.duration > 0)) {
    const transcripts = await getTranscripts(env, call.id);
    const lines = transcripts.flatMap((t) => toLines(t.dialogue ?? [], phoneKey(phone)));
    if (lines.length) added += await saveCall(env.DB, phoneKey(phone), { id: call.id, startedAt: call.createdAt, duration: call.duration, lines });
  }
  return { found: data.length, added };
}

type RecentCall = LoggedCall & { participants: { phoneNumber: string | null }[] };

/** Every call since a time. */
async function recentCalls(env: CloudflareEnv, since: string) {
  const calls: RecentCall[] = [];
  let after: string | null = null;
  // 500 calls at most, so one visit can't use up what Quo allows.
  for (let page = 0; page < 10; page++) {
    const query: URLSearchParams = new URLSearchParams({ "createdAt[gte]": since, limit: "50", ...(after && { after }) });
    const { data, nextCursor }: { data: typeof calls; nextCursor: string | null } = await request(env, `/calls?${query}`);
    calls.push(...data);
    after = nextCursor;
    if (!after) break;
  }
  return calls;
}

/** Calls with contractors lately, or with one of them, that someone answered, newest first. Read from Quo each time and never saved. */
export async function contractorCalls(env: CloudflareEnv, only: number | null = null, days = 30) {
  const { results } = await env.DB.prepare("SELECT id, name, phone, zip, state FROM companies WHERE phone IS NOT NULL AND (?1 IS NULL OR id = ?1)").bind(only).all<{ id: number; name: string; phone: string; zip: string | null; state: string | null }>();
  if (!results.length) return [];
  const byPhone = new Map(results.map((c) => [phoneKey(c.phone), c]));
  // For one company, its newest calls however old they are.
  const calls = only
    ? (await request<{ data: RecentCall[] }>(env, `/calls?participant=${encodeURIComponent(e164(results[0].phone))}&limit=20`)).data
    : await recentCalls(env, new Date(Date.now() - days * 86_400_000).toISOString());
  return calls
    .flatMap((call) => {
      const company = call.participants.map((p) => byPhone.get(phoneKey(p.phoneNumber ?? ""))).find((c) => c);
      return company && call.answeredAt && call.status === "completed" ? [{ id: call.id, at: call.createdAt, duration: call.duration, company: company.id, name: company.name, zip: company.zip, state: company.state }] : [];
    })
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 20);
}

/** What was said on a call with this company. The other side is "applicant", as in every call. Null when the call wasn't with them. */
export async function contractorLines(env: CloudflareEnv, callId: string, companyId: number): Promise<Line[] | null> {
  const company = await env.DB.prepare("SELECT phone FROM companies WHERE id = ?").bind(companyId).first<{ phone: string | null }>();
  const phone = phoneKey(company?.phone ?? "");
  if (phone.length < 7) return null;
  const speech = (await getTranscripts(env, callId)).flatMap((t) => t.dialogue ?? []);
  if (!speech.length) return [];
  return speech.some((s) => s.identifier && phoneKey(s.identifier) === phone) ? toLines(speech, phone) : null;
}

/**
 * Everyone who applied and was on a call lately, with how it went. Read from Quo each time and never saved.
 * Calls with anyone else are ignored.
 */
export async function callLog(env: CloudflareEnv, days = 30) {
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const calls = await recentCalls(env, since);
  const byPhone = new Map<string, LoggedCall[]>();
  for (const call of calls) {
    for (const key of new Set(call.participants.map((p) => phoneKey(p.phoneNumber ?? "")))) {
      if (key.length >= 7) byPhone.set(key, [...(byPhone.get(key) ?? []), call]);
    }
  }
  const [people, transcripts] = await env.DB.batch([
    env.DB.prepare("SELECT id, name, phone, status FROM applications WHERE id IN (SELECT max(id) FROM applications GROUP BY email)"),
    env.DB.prepare("SELECT DISTINCT id, lines FROM calls WHERE started_at >= ?").bind(since.slice(0, 10)),
  ]);
  const lines = new Map((transcripts.results as { id: string; lines: string }[]).map((c) => [c.id, c.lines]));
  const linesOf = (id: string) => (lines.has(id) ? (JSON.parse(lines.get(id)!) as Line[]) : null);
  return (people.results as { id: number; name: string; phone: string; status: string }[])
    .flatMap((p) => {
      const summary = summarizeCalls(byPhone.get(phoneKey(p.phone)) ?? [], linesOf);
      return summary ? [{ ...p, ...summary, callBack: summary.callBack && p.status !== "closed" && p.status !== "placed" } satisfies CallSummary & typeof p] : [];
    })
    // People who called and got nobody come first, then the longest wait.
    .sort((a, b) => Number(b.outcome === "missed") - Number(a.outcome === "missed") || a.at.localeCompare(b.at));
}

/** Texts that candidates sent lately. Read from Quo each time, and only saved when someone adds one to the notes. */
export async function newTexts(env: CloudflareEnv, days = 30) {
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const texts: QuoText[] = [];
  let after: string | null = null;
  // 300 at most, so one visit can't use up what Quo allows.
  for (let page = 0; page < 6; page++) {
    const query: URLSearchParams = new URLSearchParams({ direction: "incoming", "createdAt[gt]": since, limit: "50", ...(after && { after }) });
    const { data, nextCursor }: { data: QuoText[]; nextCursor: string | null } = await request(env, `/messages?${query}`);
    texts.push(...data);
    after = nextCursor;
    if (!after) break;
  }
  const [people, notes] = await env.DB.batch([
    env.DB.prepare("SELECT id, name, phone, email FROM applications WHERE id IN (SELECT max(id) FROM applications GROUP BY email)"),
    env.DB.prepare("SELECT email, body FROM activity WHERE kind = 'note' AND body LIKE '%They wrote:%'"),
  ]);
  return groupTexts(texts, people.results as Parameters<typeof groupTexts>[1], notes.results as Parameters<typeof groupTexts>[2], phoneKey);
}

/** "old" was connected before Quo was asked to say who is calling, so it needs connecting again. */
export async function listeningTo(env: CloudflareEnv): Promise<"all" | "old" | null> {
  const saved = await env.AUTH.get<{ events?: string[] }>(WEBHOOK_KEY, "json");
  return saved && (EVENTS.every((e) => saved.events?.includes(e)) ? "all" : "old");
}
export const isListening = async (env: CloudflareEnv) => (await listeningTo(env)) !== null;

/** Whose number this is. A family can share one, so there may be more than one person. */
export async function whoIs(db: D1Database, call: LiveCall) {
  const phone = phoneKey(call.phone);
  const [people, companies] = await db.batch([
    db.prepare(`SELECT id, name FROM applications WHERE id IN (SELECT max(id) FROM applications GROUP BY email) AND ${PLAIN_PHONE} IN (?, ?) ORDER BY id DESC LIMIT 5`).bind(phone, `1${phone}`),
    db.prepare(`SELECT id, name FROM companies WHERE ${PLAIN_PHONE} IN (?, ?) LIMIT 5`).bind(phone, `1${phone}`),
  ]);
  return { ...call, people: people.results as { id: number; name: string }[], companies: companies.results as { id: number; name: string }[] };
}

/** Asks Quo to tell this site about calls, texts and new transcripts. Safe to repeat. */
export async function startListening(env: CloudflareEnv) {
  const site = await loadSite(env);
  const old = await env.AUTH.get<{ id: string }>(WEBHOOK_KEY, "json");
  const { data } = await request<{ data: { id: string; key: string } }>(env, "/webhooks", {
    method: "POST",
    body: { events: EVENTS, url: `${site.url}/api/quo`, label: site.name },
  });
  await env.AUTH.put(WEBHOOK_KEY, JSON.stringify({ id: data.id, key: data.key, events: EVENTS }));
  if (old) await request(env, `/webhooks/${encodeURIComponent(old.id)}`, { method: "DELETE" }).catch(() => {});
}

/** True when Quo really sent this, checked against the exact bytes received. */
async function isGenuine(env: CloudflareEnv, headers: Headers, body: string) {
  const [id, time, signatures] = ["webhook-id", "webhook-timestamp", "webhook-signature"].map((h) => headers.get(h));
  if (!id || !time || !signatures || !(Math.abs(Date.now() / 1000 - Number(time)) <= MAX_AGE_SECONDS)) return false;
  const saved = await env.AUTH.get<{ key: string }>(WEBHOOK_KEY, "json");
  if (!saved) return false;
  const bytes = (base64: string) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("raw", bytes(saved.key.replace(/^whsec_/, "")), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const signed = new TextEncoder().encode(`${id}.${time}.${body}`);
  for (const entry of signatures.split(" ")) {
    const [version, signature] = entry.split(",");
    try {
      if (version === "v1" && signature && (await crypto.subtle.verify("HMAC", key, bytes(signature), signed))) return true;
    } catch {
      // Not base64, so not a match.
    }
  }
  return false;
}

type TranscriptEvent = {
  type: string;
  data: {
    resource: { id?: string; direction?: "incoming" | "outgoing"; callId: string; createdAt: string; duration: number; processingStatus: string; dialogue: Speech[] | null };
    context: { participants?: { external?: string[] } };
  };
};

/** Handles one delivery. Calls with people who never applied are ignored, not stored. */
export async function receiveTranscript(env: CloudflareEnv, headers: Headers, body: string): Promise<{ status: number; added: number; callId?: string; heard?: CallEvent; texted?: boolean }> {
  if (!(await isGenuine(env, headers, body))) return { status: 401, added: 0 };
  const event: TranscriptEvent = JSON.parse(body);
  const { resource, context } = event.data;
  // Texts are read from Quo when someone looks, so this only says there is one.
  if (event.type === TEXT) return { status: 200, added: 0, texted: true };
  if (callEvents.includes(event.type) && resource.id) {
    const phone = context.participants?.external?.find((n) => phoneKey(n).length >= 7);
    return { status: 200, added: 0, heard: { type: event.type, id: resource.id, at: resource.createdAt, direction: resource.direction, phone } };
  }
  if (event.type !== EVENT || resource.processingStatus !== "completed") return { status: 200, added: 0 };

  // Fetched again where possible, because a paused call sends one part per delivery.
  const parts = await getTranscripts(env, resource.callId).catch(() => []);
  let added = 0;
  for (const number of context.participants?.external ?? []) {
    const phone = phoneKey(number);
    if (phone.length < 7) continue; // Withheld numbers and short codes
    const speech = parts.length ? parts.flatMap((p) => p.dialogue ?? []) : (resource.dialogue ?? []);
    const lines = toLines(speech, phone);
    const duration = parts.reduce((sum, p) => sum + p.duration, 0) || resource.duration;
    if (lines.length) added += await saveCall(env.DB, phone, { id: resource.callId, startedAt: parts[0]?.startTime ?? resource.createdAt, duration, lines });
  }
  return { status: 200, added, callId: resource.callId };
}
