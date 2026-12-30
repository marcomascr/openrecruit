import { DurableObject } from "cloudflare:workers";
// @ts-ignore: created by `opennextjs-cloudflare build`
import app from "../.open-next/worker.js";
import { currentCall, nextCall, type CallEvent, type LiveCall } from "../lib/live-call";
import { readSession, roles, sha256 } from "../lib/session";
import { closed, iceServers, isToken, join, LOST_AFTER_MS, newToken, readMessage, type FromRoom, type IceServer, type Seat } from "../lib/video";

/**
 * Holds the live connections from open admin pages. It only ever sends the word "changed" or "call",
 * and each page then fetches the details itself, which checks its sign-in again.
 * Connections hibernate, so idle dashboards cost nothing to keep open.
 */
export class AdminFeed extends DurableObject<CloudflareEnv> {
  constructor(ctx: DurableObjectState, env: CloudflareEnv) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  async fetch() {
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  /** Remembers who is on the phone, and tells the open pages when that changed. */
  async heardCall(event: CallEvent) {
    const now = (await this.ctx.storage.get<LiveCall>("call")) ?? null;
    const next = nextCall(now, event);
    if (next === now) return;
    await this.ctx.storage.put("call", next);
    this.tell("call");
  }

  async currentCall() {
    return currentCall((await this.ctx.storage.get<LiveCall>("call")) ?? null);
  }

  /** A candidate opened their video interview and nobody is there yet. */
  async waiting(person: number) {
    this.tell(`interview ${person}`);
  }

  async notify() {
    this.tell("changed");
  }

  private tell(word: string) {
    for (const socket of this.ctx.getWebSockets()) {
      try {
        socket.send(word);
      } catch {
        // This one is already closing. The others still need to hear.
      }
    }
  }
}

type Room = { person: number; language: "en" | "es"; until: number };

/**
 * One video interview link. It lets the two pages find each other and then passes on what they need to connect.
 * Picture and sound go between the two devices, never through here, and nothing said is kept.
 */
export class VideoRoom extends DurableObject<CloudflareEnv> {
  private servers?: { at: number; list: IceServer[] };
  private told = 0;

  constructor(ctx: DurableObjectState, env: CloudflareEnv) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  async open(person: number, language: "en" | "es", until: number) {
    await this.ctx.storage.put("room", { person, language, until } satisfies Room);
    await this.ctx.storage.setAlarm(until);
  }

  async info() {
    const room = await this.room();
    return room && { language: room.language, until: room.until };
  }

  /** A new key each time, and only a scrambled copy stays here. */
  async hostKey() {
    const key = newToken();
    await this.ctx.storage.put("host", await sha256(key));
    return key;
  }

  async remove() {
    for (const socket of this.ctx.getWebSockets()) socket.close(closed.gone, "gone");
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }

  async alarm() {
    await this.remove();
  }

  async fetch() {
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    if (!(await this.room())) server.close(closed.gone, "gone");
    // Pages that connect and never say who they are.
    else if (this.ctx.getWebSockets().filter((s) => !s.deserializeAttachment()).length > 10) server.close(closed.refused, "refused");
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(socket: WebSocket, raw: string | ArrayBuffer) {
    const message = readMessage(raw);
    if (!message) return;
    const seat = socket.deserializeAttachment() as Seat | null;
    if (!seat) {
      if (message.type !== "hello") return socket.close(closed.refused, "refused");
      const room = await this.room();
      if (!room) return socket.close(closed.gone, "gone");
      if (message.role === "host" && (!message.key || (await sha256(message.key)) !== (await this.ctx.storage.get("host")))) return socket.close(closed.refused, "refused");
      const seated = this.seated();
      const result = join(message, seated, (await this.ctx.storage.get<string[]>("allowed")) ?? []);
      if (result.busy) return socket.close(closed.busy, "busy");
      for (const s of seated) if (result.replaces.includes(s.seat)) this.dismiss(s.socket);
      socket.serializeAttachment(result.seat);
      if (result.seat.admitted) await this.sendServers(socket);
      this.announce();
      if (message.role === "guest" && !this.at("host") && Date.now() - this.told > 60_000) {
        this.told = Date.now();
        this.ctx.waitUntil(this.env.ADMIN_FEED.getByName("main").waiting(room.person).catch((error) => console.error("Announcing a candidate failed:", error)));
      }
      return;
    }
    if (message.type === "signal") {
      const other = this.at(seat.role === "host" ? "guest" : "host");
      if (seat.admitted && other?.seat.admitted) this.send(other.socket, message);
      return;
    }
    if (seat.role !== "host") return;
    const guest = this.at("guest");
    if (message.type === "admit" && guest && !guest.seat.admitted) {
      await this.ctx.storage.put("allowed", [guest.seat.id]);
      guest.socket.serializeAttachment({ ...guest.seat, admitted: true } satisfies Seat);
      await this.sendServers(guest.socket);
      this.announce();
    } else if (message.type === "end") {
      // Coming back means asking to be let in again.
      await this.ctx.storage.delete("allowed");
      if (!guest) return;
      this.send(guest.socket, { type: "ended" });
      this.dismiss(guest.socket);
      this.announce();
    }
  }

  async webSocketClose(socket: WebSocket, code: number) {
    const was = socket.deserializeAttachment() as Seat | null;
    socket.serializeAttachment(null);
    try {
      socket.close(code === 1005 || code === 1006 ? 1000 : code);
    } catch {
      // Already closed.
    }
    if (was) this.announce(socket);
  }

  async webSocketError(socket: WebSocket) {
    await this.webSocketClose(socket, 1006);
  }

  private async room() {
    const room = await this.ctx.storage.get<Room>("room");
    return room && room.until > Date.now() ? room : null;
  }

  private seated() {
    return this.ctx.getWebSockets().flatMap((socket) => {
      const seat = socket.readyState === WebSocket.OPEN ? (socket.deserializeAttachment() as Seat | null) : null;
      if (!seat) return [];
      const heard = this.ctx.getWebSocketAutoResponseTimestamp(socket)?.getTime();
      return [{ socket, seat, lost: heard !== undefined && Date.now() - heard > LOST_AFTER_MS }];
    });
  }

  private at(role: Seat["role"]) {
    return this.seated().find((s) => s.seat.role === role);
  }

  private dismiss(socket: WebSocket) {
    socket.serializeAttachment(null);
    socket.close(closed.moved, "moved");
  }

  private send(socket: WebSocket, message: FromRoom) {
    try {
      socket.send(JSON.stringify(message));
    } catch {
      // This one is already closing.
    }
  }

  private async sendServers(socket: WebSocket) {
    if (!this.servers || Date.now() - this.servers.at > 60 * 60 * 1000) this.servers = { at: Date.now(), list: await iceServers(this.env) };
    this.send(socket, { type: "ice", servers: this.servers.list });
  }

  /** Tells both pages who is here. */
  private announce(except?: WebSocket) {
    const all = this.seated().filter((s) => s.socket !== except);
    const host = all.find((s) => s.seat.role === "host")?.seat, guest = all.find((s) => s.seat.role === "guest")?.seat;
    for (const { socket, seat } of all)
      this.send(socket, { type: "room", host: host?.page ?? null, guest: guest ? { page: guest.page, device: guest.device, admitted: guest.admitted } : null, admitted: seat.admitted });
  }
}

/** Browsers let any site open a WebSocket, so only accept our own pages. */
function refuse(request: Request) {
  if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return new Response("Expected a WebSocket", { status: 426 });
  const origin = request.headers.get("Origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== new URL(request.url).host) return new Response("Forbidden", { status: 403 });
}

function connectVideo(request: Request, env: CloudflareEnv) {
  const token = new URL(request.url).searchParams.get("room");
  return refuse(request) ?? (isToken(token) ? env.VIDEO_ROOM.getByName(token).fetch(request) : new Response("Not found", { status: 404 }));
}

async function connect(request: Request, env: CloudflareEnv) {
  const refused = refuse(request);
  if (refused) return refused;
  const name = `${roles.admin.sessionCookie}=`;
  const token = request.headers.get("Cookie")?.split(/;\s*/).find((c) => c.startsWith(name))?.slice(name.length);
  if (!(await readSession(env, "admin", token))) return new Response("Signed out", { status: 401 });
  return env.ADMIN_FEED.getByName("main").fetch(request);
}

export default {
  fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (pathname === "/interview/live") return connectVideo(request, env);
    return pathname === "/admin/live" ? connect(request, env) : app.fetch(request, env, ctx);
  },
} satisfies ExportedHandler<CloudflareEnv>;
