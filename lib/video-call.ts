import { closed, deviceOf, type Device, type FromPage, type FromRoom, type IceServer, type Role, type Shares, type Signal } from "./video";

/** Where a call is. `waiting` is before the interviewer lets the candidate in, or before the candidate comes. */
export type Phase = "joining" | "waiting" | "connecting" | "live" | "reconnecting" | "ended" | "gone" | "moved" | "busy" | "refused";
export type CallState = {
  phase: Phase;
  /** Whether the other side has the page open. */
  there: boolean;
  /** The candidate's device, and whether they were let in. */
  guest: { device: Device; admitted: boolean } | null;
  /** The other side's picture and sound. */
  remote: MediaStream | null;
  /** What the other side turned on. */
  shares: Shares;
  weak: boolean;
};

const PING_MS = 10_000;
const PATIENCE_MS = 8_000;
const wait = (n: number) => Math.min(5000, 400 * 2 ** n) * (0.75 + Math.random() / 2);
const random = () => crypto.randomUUID();
const over: Phase[] = ["ended", "gone", "moved", "busy", "refused"];

/** The camera works the right way up by itself: tall on an upright phone, wide on a computer. */
export const cameraWish = (facing: "user" | "environment" = "user"): MediaTrackConstraints => ({ facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } });
export const soundWish: MediaTrackConstraints = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };

/**
 * One side of a one-on-one call. Only the interviewer's side starts calls and only the candidate's side answers,
 * so the two can never talk over each other. Losing the room, the network or a page repairs itself.
 */
export class VideoCall {
  state: CallState = { phase: "joining", there: false, guest: null, remote: null, shares: { camera: true, mic: true }, weak: false };
  private readonly page = random();
  private socket?: WebSocket;
  private pc?: RTCPeerConnection;
  private call = "";
  /** Goes up with every offer, so an answer to an older one is ignored. */
  private seq = 0;
  private otherPage: string | null = null;
  /** True until the room has answered on this connection. */
  private newLine = true;
  private mine: Shares = { camera: true, mic: true };
  private servers: IceServer[] = [];
  private early: Signal[] = [];
  private queue: Promise<unknown> = Promise.resolve();
  private failures = 0;
  private stopped = false;
  private heard = 0;
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private retry?: ReturnType<typeof setTimeout>;
  private repair?: ReturnType<typeof setTimeout>;
  private lost = { packets: 0, received: 0 };
  private onceLive = false;
  /** When this call last worked, or began. */
  private worked = 0;
  private offered = 0;

  constructor(
    private readonly me: { token: string; role: Role; id: string; device: Device; key?: string },
    private tracks: { audio: MediaStreamTrack | null; video: MediaStreamTrack | null },
    private readonly changed: (state: CallState) => void,
  ) {
    const beat = setInterval(() => this.beat(), PING_MS);
    const stats = setInterval(() => void this.measure(), 3000);
    this.timers.add(beat).add(stats);
    window.addEventListener("online", this.wake);
    document.addEventListener("visibilitychange", this.wake);
    this.connect();
  }

  /** Changes what the other side sees or hears, without interrupting. */
  async use(kind: "audio" | "video", track: MediaStreamTrack | null) {
    this.tracks[kind] = track;
    await this.sender(kind)?.sender.replaceTrack(track);
  }

  /** Tells the other side what is turned on, so they see "Camera off" and not a black picture. */
  share(mine: Shares) {
    this.mine = mine;
    this.signal({ shares: mine });
  }

  admit() {
    this.say({ type: "admit" });
  }

  /** Ends it for both. Only the interviewer's page can. */
  end() {
    this.say({ type: "end" });
    this.hangUp();
    this.onceLive = false;
    this.update({ phase: "waiting", remote: null, weak: false });
  }

  stop(phase?: Phase) {
    if (this.stopped) return;
    this.stopped = true;
    this.timers.forEach(clearInterval);
    clearTimeout(this.retry);
    clearTimeout(this.repair);
    window.removeEventListener("online", this.wake);
    document.removeEventListener("visibilitychange", this.wake);
    this.hangUp();
    this.socket?.close(1000);
    if (phase) this.update({ phase, remote: null, weak: false });
  }

  private update(next: Partial<CallState>) {
    this.state = { ...this.state, ...next };
    this.changed(this.state);
  }

  private say(message: FromPage) {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message));
  }

  private signal(signal: Omit<Signal, "call" | "seq"> & Partial<Pick<Signal, "seq">>) {
    this.say({ type: "signal", signal: { call: this.call, seq: this.seq, ...signal } });
  }

  // The line to the room

  private connect() {
    if (this.stopped) return;
    clearTimeout(this.retry);
    const socket = new WebSocket(`${location.origin.replace(/^http/, "ws")}/interview/live?room=${this.me.token}`);
    this.socket = socket;
    this.heard = Date.now();
    this.newLine = true;
    socket.onopen = () => {
      const { role, id, device, key } = this.me;
      socket.send(JSON.stringify({ type: "hello", role, id, page: this.page, device, key } satisfies FromPage));
      socket.send("ping");
    };
    socket.onmessage = (event) => {
      if (socket !== this.socket) return;
      this.heard = Date.now();
      if (event.data === "pong") return;
      this.failures = 0;
      const message = JSON.parse(event.data) as FromRoom;
      // One at a time and in order, because an answer must not arrive in the middle of an offer.
      this.queue = this.queue.then(() => this.receive(message)).catch((error) => {
        console.error("Video message failed:", error);
        this.mend(0);
      });
    };
    socket.onclose = ({ code }) => {
      if (socket !== this.socket || this.stopped) return;
      const why = (Object.entries(closed) as [Phase, number][]).find(([, c]) => c === code)?.[0];
      if (why) return this.stop(why);
      this.again();
    };
  }

  private again() {
    clearTimeout(this.retry);
    this.retry = setTimeout(() => this.connect(), wait(this.failures++));
  }

  private replaceSocket() {
    const old = this.socket;
    this.socket = undefined;
    old?.close();
    this.connect();
  }

  private beat() {
    if (this.socket?.readyState === WebSocket.OPEN) {
      if (Date.now() - this.heard > PING_MS + PATIENCE_MS) return this.replaceSocket();
      this.socket.send("ping");
    } else if (this.socket?.readyState === WebSocket.CONNECTING && Date.now() - this.heard > PATIENCE_MS) this.replaceSocket();
  }

  /** The phone woke up, or changed from Wi-Fi to cellular. The old connection may look fine for a while without working. */
  private wake = () => {
    if (this.stopped || document.hidden) return;
    if (this.socket?.readyState !== WebSocket.OPEN) return this.replaceSocket();
    const asked = Date.now();
    this.socket.send("ping");
    setTimeout(() => {
      if (!this.stopped && this.heard < asked) this.replaceSocket();
    }, 2500);
    if (this.pc && this.pc.connectionState !== "connected") this.mend(0);
  };

  private async receive(message: FromRoom) {
    if (this.stopped) return;
    if (message.type === "ended") return this.stop("ended");
    if (message.type === "ice") {
      this.servers = message.servers;
      this.pc?.setConfiguration({ iceServers: this.servers });
      return;
    }
    if (message.type === "signal") return this.me.role === "host" ? this.hostHears(message.signal) : this.guestHears(message.signal);

    const other = this.me.role === "host" ? (message.guest?.page ?? null) : message.host;
    const admitted = this.me.role === "host" ? !!message.guest?.admitted : message.admitted;
    const newLine = this.newLine, wasThere = this.state.there;
    this.newLine = false;
    // They opened the page again, so what was connected to the old one is over.
    if (other !== null && this.otherPage !== null && other !== this.otherPage) this.hangUp();
    if (other !== null) this.otherPage = other;
    if (this.me.role === "host" && message.guest && !admitted) this.hangUp();
    const connected = this.pc?.connectionState === "connected";
    this.update({
      there: other !== null,
      guest: message.guest && { device: message.guest.device, admitted: message.guest.admitted },
      // Video keeps going when only the line to the room breaks.
      phase: connected ? "live" : admitted ? (this.onceLive ? "reconnecting" : "connecting") : "waiting",
    });
    if (!admitted || other === null) return;
    if (this.me.role === "host" && !this.pc) await this.start();
    // Something may have been sent while one of the two was away.
    else if ((newLine || !wasThere) && this.pc && !connected) this.mend(0);
  }

  // The video itself

  private sender(kind: "audio" | "video") {
    return this.pc?.getTransceivers().find((t) => t.receiver.track.kind === kind);
  }

  private hangUp() {
    clearTimeout(this.repair);
    this.repair = undefined;
    const pc = this.pc;
    this.pc = undefined;
    this.early = [];
    if (!pc) return;
    pc.onicecandidate = pc.ontrack = pc.onconnectionstatechange = null;
    pc.close();
  }

  private open(call: string) {
    this.hangUp();
    this.call = call;
    this.lost = { packets: 0, received: 0 };
    this.worked = Date.now();
    const pc = new RTCPeerConnection({ iceServers: this.servers, bundlePolicy: "max-bundle" });
    const remote = new MediaStream();
    this.pc = pc;
    pc.onicecandidate = ({ candidate }) => this.signal({ candidate: candidate?.toJSON() as Record<string, unknown> | null });
    pc.ontrack = ({ track }) => {
      remote.addTrack(track);
      this.update({ remote });
    };
    pc.onconnectionstatechange = () => {
      if (this.pc !== pc) return;
      const now = pc.connectionState;
      if (now === "connected") {
        clearTimeout(this.repair);
        this.repair = undefined;
        this.onceLive = true;
        this.update({ phase: "live" });
        this.signal({ shares: this.mine });
        void this.limit();
      } else if (now === "disconnected" || now === "failed") {
        this.worked = Date.now();
        this.update({ phase: "reconnecting" });
        // A short break often heals by itself.
        this.mend(now === "failed" ? 0 : 1500);
      }
    };
    return pc;
  }

  /** Finds a new way through. After several seconds without one, starts over. */
  private mend(after: number) {
    if (this.stopped || !this.pc) return;
    if (this.me.role === "guest") {
      clearTimeout(this.repair);
      this.repair = setTimeout(() => {
        if (this.pc?.connectionState === "connected") return;
        this.signal({ restart: true });
        this.mend(5000);
      }, after);
      return;
    }
    clearTimeout(this.repair);
    // Both sides may ask at once. One try every two seconds is enough.
    const pause = Math.max(after, this.offered + 2000 - Date.now());
    this.repair = setTimeout(async () => {
      const pc = this.pc;
      if (!pc || pc.connectionState === "connected") return;
      if (Date.now() - this.worked > 10_000) return void (this.queue = this.queue.then(() => this.start()).catch(console.error));
      await (this.queue = this.queue.then(() => (this.pc === pc ? this.offer(true) : undefined)).catch((error) => console.error("Repairing the video failed:", error)));
      if (this.pc === pc && !this.stopped) this.mend(4000);
    }, pause);
  }

  /** Sound first, and a picture that fits a phone connection. The browser lowers it more by itself when the network is slow. */
  private async limit() {
    for (const kind of ["audio", "video"] as const) {
      const sender = this.sender(kind)?.sender;
      const parameters = sender?.getParameters();
      if (!sender || !parameters?.encodings?.length) continue;
      parameters.encodings[0].priority = kind === "audio" ? "high" : "low";
      if (kind === "video") parameters.encodings[0].maxBitrate = 1_800_000;
      await sender.setParameters(parameters).catch(() => {});
    }
  }

  private async start() {
    if (this.stopped || this.me.role !== "host" || !this.state.guest?.admitted) return;
    const pc = this.open(random());
    for (const kind of ["audio", "video"] as const) {
      const { sender } = pc.addTransceiver(kind, { direction: "sendrecv" });
      await sender.replaceTrack(this.tracks[kind]);
    }
    await this.offer(false);
    this.mend(12_000);
  }

  private async offer(iceRestart: boolean) {
    const pc = this.pc;
    if (!pc) return;
    this.seq++;
    this.offered = Date.now();
    await pc.setLocalDescription(await pc.createOffer({ iceRestart }));
    if (this.pc === pc) this.signal({ description: { type: "offer", sdp: pc.localDescription!.sdp } });
  }

  private async hostHears(s: Signal) {
    if (s.shares) return this.update({ shares: s.shares });
    if (s.restart) return this.pc ? this.mend(0) : this.start();
    if (!this.pc || s.call !== this.call) return;
    if (s.description) {
      if (s.seq !== this.seq || this.pc.signalingState !== "have-local-offer") return;
      await this.pc.setRemoteDescription(s.description);
      return this.useEarly();
    }
    return this.hearCandidate(s);
  }

  private async guestHears(s: Signal) {
    if (s.shares) return this.update({ shares: s.shares });
    if (s.description?.type === "offer") {
      // A new call from the interviewer replaces this one. Addresses that came first are kept.
      const pc = this.pc && s.call === this.call ? this.pc : this.open(s.call);
      this.seq = s.seq;
      await pc.setRemoteDescription(s.description);
      for (const t of pc.getTransceivers()) {
        t.direction = "sendrecv";
        await t.sender.replaceTrack(this.tracks[t.receiver.track.kind as "audio" | "video"]);
      }
      await pc.setLocalDescription(await pc.createAnswer());
      if (this.pc !== pc) return;
      this.signal({ description: { type: "answer", sdp: pc.localDescription!.sdp } });
      this.mend(12_000);
      return this.useEarly();
    }
    if (this.pc && s.call === this.call) return this.hearCandidate(s);
  }

  private async hearCandidate(s: Signal) {
    if (s.candidate === undefined || !this.pc) return;
    if (!this.pc.remoteDescription) return void this.early.push(s);
    // One that belongs to an earlier try is no use, and no harm.
    if (s.candidate) await this.pc.addIceCandidate(s.candidate as RTCIceCandidateInit).catch(() => {});
  }

  private async useEarly() {
    for (const s of this.early.splice(0)) await this.hearCandidate(s);
  }

  private async measure() {
    const pc = this.pc;
    if (!pc || pc.connectionState !== "connected") return;
    let packets = 0, received = 0;
    (await pc.getStats()).forEach((r) => {
      if (r.type !== "inbound-rtp") return;
      packets += r.packetsLost ?? 0;
      received += r.packetsReceived ?? 0;
    });
    const gone = packets - this.lost.packets, came = received - this.lost.received;
    this.lost = { packets, received };
    const weak = came < 20 || gone / Math.max(1, gone + came) > 0.08;
    if (weak !== this.state.weak && this.pc === pc) this.update({ weak });
  }
}

export const isOver = (phase: Phase) => over.includes(phase);

export const deviceKind = () => deviceOf(navigator.userAgent, navigator.maxTouchPoints, matchMedia("(pointer: coarse)").matches);
