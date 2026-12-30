// Rules for a one-on-one video interview, shared by the page, the app's API and the Worker.
// Keep Next.js and Cloudflare imports out of this file.

/** How long a link works after it was last made, opened or copied by the interviewer. */
export const LINK_DAYS = 14;
/** A page that has said nothing for this long has lost its connection. Pages say something every 10 seconds. */
export const LOST_AFTER_MS = 25_000;
const MAX_MESSAGE = 64_000;

export type Role = "host" | "guest";
export type Device = "phone" | "computer";
export type Hello = { type: "hello"; role: Role; id: string; page: string; device: Device; key?: string };
export type Seat = { role: Role; id: string; page: string; device: Device; admitted: boolean };
/** Whether a side shows its camera and can be heard. */
export type Shares = { camera: boolean; mic: boolean };
/** What one page tells the other to connect the video. The room passes it on without reading it. */
export type Signal = { call: string; seq: number; description?: { type: "offer" | "answer"; sdp: string }; candidate?: Record<string, unknown> | null; restart?: boolean; shares?: Shares };
export type IceServer = { urls: string | string[]; username?: string; credential?: string };

export type FromPage = Hello | { type: "admit" } | { type: "end" } | { type: "signal"; signal: Signal };
export type FromRoom =
  | { type: "room"; host: string | null; guest: { page: string; device: Device; admitted: boolean } | null; admitted: boolean }
  | { type: "ice"; servers: IceServer[] }
  | { type: "signal"; signal: Signal }
  | { type: "ended" };

/** Why the room closed a connection for good. Any other code means try again. */
export const closed = { gone: 4004, moved: 4001, busy: 4009, refused: 4003 } as const;

export const isToken = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{32}$/.test(value);
export const newToken = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");

const word = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 100;

/** A message from a page, or null when it isn't one we know. */
export function readMessage(raw: unknown): FromPage | null {
  if (typeof raw !== "string" || raw.length > MAX_MESSAGE) return null;
  let m: Record<string, unknown>;
  try {
    m = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!m || typeof m !== "object") return null;
  if (m.type === "admit" || m.type === "end") return { type: m.type };
  if (m.type === "signal" && m.signal && typeof m.signal === "object") return { type: "signal", signal: m.signal as Signal };
  if (m.type !== "hello" || (m.role !== "host" && m.role !== "guest") || !word(m.id) || !word(m.page)) return null;
  return { type: "hello", role: m.role, id: m.id, page: m.page, device: m.device === "phone" ? "phone" : "computer", key: word(m.key) ? m.key : undefined };
}

/**
 * Decides what happens when a page joins. There is one chair for each side.
 * The interviewer always gets theirs. A candidate gets theirs unless someone else is sitting in it with a working connection.
 */
export function join(hello: Hello, seated: { seat: Seat; lost: boolean }[], allowed: string[]): { busy: true } | { busy: false; seat: Seat; replaces: Seat[] } {
  const there = seated.filter((s) => s.seat.role === hello.role);
  if (hello.role === "guest" && there.some((s) => s.seat.id !== hello.id && !s.lost)) return { busy: true };
  const { role, id, page, device } = hello;
  return { busy: false, seat: { role, id, page, device, admitted: role === "host" || allowed.includes(id) }, replaces: there.map((s) => s.seat) };
}

const STUN: IceServer[] = [{ urls: ["stun:stun.cloudflare.com:3478"] }];

/**
 * Addresses that help two devices find each other. With a TURN key, video still gets through on networks that block direct calls.
 * Without one, or when Cloudflare doesn't answer, only direct calls work.
 */
export async function iceServers(env: { TURN_KEY_ID?: string; TURN_KEY_API_TOKEN?: string }, get: typeof fetch = fetch): Promise<IceServer[]> {
  if (!env.TURN_KEY_ID || !env.TURN_KEY_API_TOKEN) return STUN;
  try {
    const response = await get(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.TURN_KEY_API_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ ttl: 6 * 60 * 60 }),
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) throw new Error(`Status ${response.status}`);
    const { iceServers: servers } = (await response.json()) as { iceServers?: IceServer[] };
    if (!Array.isArray(servers) || !servers.length) throw new Error("No servers in the answer");
    return servers;
  } catch (error) {
    console.error("Getting video servers failed:", error);
    return STUN;
  }
}

/** A phone or tablet, or a computer. An iPad says it is a Mac, but Macs have no touch screen. */
export const deviceOf = (agent: string, touches: number, coarse: boolean): Device =>
  /iPhone|iPod|iPad|Android|Mobile/i.test(agent) || (touches > 1 && (coarse || /Macintosh/.test(agent))) ? "phone" : "computer";

/** Apps such as Facebook open links in their own browser, where the camera often doesn't work. */
export const inAppBrowser = (agent: string) => /FBAN|FBAV|FB_IAB|Instagram|LinkedInApp|Snapchat|TikTok|musical_ly|\bLine\/|MicroMessenger|; wv\)/i.test(agent);
