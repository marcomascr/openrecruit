"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { inAppBrowser, type Device } from "@/lib/video";
import { cameraWish, deviceKind, isOver, soundWish, VideoCall, type CallState } from "@/lib/video-call";
import { getMedia, stopMedia, type Media, type MediaProblem } from "./media";
import { Self } from "./Picture";
import { words, type Words } from "./words";

const button = "inline-flex min-h-12 items-center justify-center border px-6 text-[0.8125rem] font-medium tracking-[0.04em] uppercase transition-colors duration-200";
const light = `${button} border-white bg-white text-black hover:bg-transparent hover:text-white disabled:opacity-50`;
const outline = `${button} border-white text-white hover:bg-white hover:text-black`;

/** The same person keeps their place when the page loads again. */
function visitor(token: string) {
  const key = `interview ${token}`;
  try {
    const id = sessionStorage.getItem(key) ?? crypto.randomUUID();
    sessionStorage.setItem(key, id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

/** The candidate's side: a camera check, a waiting room and the call. Tall on phones and wide on computers. */
export function CandidateRoom({ token, language, open, business, email }: { token: string; language: "en" | "es"; open: boolean; business: string; email: string }) {
  const [locale, setLocale] = useState(language);
  const [device, setDevice] = useState<Device | null>(null);
  const [blocked, setBlocked] = useState<"app" | "old" | null>(null);
  const [media, setMedia] = useState<Media | null>(null);
  const [problem, setProblem] = useState<MediaProblem | null>(null);
  const [asking, setAsking] = useState(false);
  const [call, setCall] = useState<CallState | null>(null);
  const [left, setLeft] = useState(false);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [on, setOn] = useState({ camera: true, mic: true });
  const line = useRef<VideoCall | null>(null);
  const live = useRef({ media, facing, on });
  useEffect(() => {
    live.current = { media, facing, on };
  });
  const w = words[locale];
  const joined = call !== null && !isOver(call.phase);

  // Only the browser knows these, so they come after the first picture of the page.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDevice(deviceKind());
    if (inAppBrowser(navigator.userAgent)) setBlocked("app");
    else if (!navigator.mediaDevices?.getUserMedia || !("RTCPeerConnection" in window)) setBlocked("old");
  }, []);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  useEffect(
    () => () => {
      line.current?.stop();
      stopMedia(live.current.media);
    },
    [],
  );

  const turnOn = useCallback(async () => {
    setAsking(true);
    setProblem(null);
    const got = await getMedia();
    setAsking(false);
    if (typeof got === "string") return setProblem(got);
    setFacing("user");
    setOn({ camera: !!got.video, mic: true });
    setMedia(got);
  }, []);

  function join() {
    if (!media || !device) return;
    setLeft(false);
    line.current?.stop();
    const next = new VideoCall({ token, role: "guest", id: visitor(token), device }, media, (state) => {
      setCall(state);
      if (isOver(state.phase)) finish();
    });
    next.share(on);
    line.current = next;
    setCall(next.state);
  }

  /** Turns the camera light off as soon as the call is over. */
  function finish() {
    line.current = null;
    stopMedia(live.current.media);
    setMedia(null);
  }
  function leave() {
    line.current?.stop("ended");
    setLeft(true);
  }

  function toggle(what: "camera" | "mic") {
    const next = { ...on, [what]: !on[what] };
    if (media) {
      media.audio.enabled = next.mic;
      if (media.video) media.video.enabled = next.camera;
    }
    setOn(next);
    line.current?.share(next);
  }

  async function flip() {
    if (!media?.video) return;
    const to = facing === "user" ? "environment" : "user";
    // Many phones can only run one camera, so the old one stops first.
    media.video.stop();
    const get = async (f: typeof to) => (await navigator.mediaDevices.getUserMedia({ video: cameraWish(f) })).getVideoTracks()[0];
    let used: typeof to = to;
    const video = await get(to).catch(() => ((used = facing), get(facing).catch(() => null)));
    if (video) video.enabled = on.camera;
    setFacing(used);
    setMedia({ ...media, video });
    await line.current?.use("video", video);
  }

  // Phones turn the camera or microphone off during a phone call or behind another app. This turns them on again.
  useEffect(() => {
    if (!joined) return;
    const restore = async () => {
      const { media: m, facing: f, on: o } = live.current;
      if (document.hidden || !m) return;
      const fresh = { ...m };
      if (m.audio.readyState === "ended") {
        const audio = (await navigator.mediaDevices.getUserMedia({ audio: soundWish }).catch(() => null))?.getAudioTracks()[0];
        if (audio) {
          audio.enabled = o.mic;
          fresh.audio = audio;
          await line.current?.use("audio", audio);
        }
      }
      if (m.video?.readyState === "ended") {
        const video = (await navigator.mediaDevices.getUserMedia({ video: cameraWish(f) }).catch(() => null))?.getVideoTracks()[0];
        if (video) {
          video.enabled = o.camera;
          fresh.video = video;
          await line.current?.use("video", video);
        }
      }
      if (fresh.audio !== m.audio || fresh.video !== m.video) setMedia(fresh);
    };
    document.addEventListener("visibilitychange", restore);
    window.addEventListener("focus", restore);
    return () => {
      document.removeEventListener("visibilitychange", restore);
      window.removeEventListener("focus", restore);
    };
  }, [joined]);

  // Keeps the screen from turning off.
  useEffect(() => {
    if (!joined || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let done = false;
    const hold = () => {
      if (document.hidden) return;
      navigator.wakeLock.request("screen").then((l) => (done ? void l.release() : (lock = l)), () => {});
    };
    hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      done = true;
      document.removeEventListener("visibilitychange", hold);
      void lock?.release();
    };
  }, [joined]);

  const other = locale === "en" ? "es" : "en";
  const frame = (children: React.ReactNode) => (
    <div className="flex min-h-dvh flex-col bg-ink text-white">
      <header className="flex items-center justify-between px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-3 sm:px-8">
        <span className="text-[0.9375rem] font-semibold tracking-[-0.02em]">{business}</span>
        <button type="button" lang={other} onClick={() => setLocale(other)} className="min-h-11 px-1 text-sm underline underline-offset-4">{w.other}</button>
      </header>
      <main id="main" tabIndex={-1} className="flex flex-1 flex-col px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] outline-none sm:px-8">{children}</main>
    </div>
  );
  const message = (title: string, more: React.ReactNode, action?: React.ReactNode) =>
    frame(
      <div className="my-auto max-w-xl py-10">
        <h1 className="text-3xl leading-tight font-semibold tracking-[-0.03em] text-balance sm:text-4xl">{title}</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-dark">{more}</p>
        {action && <div className="mt-8 flex flex-wrap gap-3">{action}</div>}
      </div>,
    );

  if (!open || call?.phase === "gone")
    return message(w.gone, <>{w.goneMore}<a className="text-white underline underline-offset-4" href={`mailto:${email}`}>{email}</a>.</>);
  if (blocked === "app") return message(w.blockedApp, w.blockedAppMore, <CopyLink w={w} />);
  if (blocked === "old") return message(w.old, w.oldMore, <CopyLink w={w} />);
  if (problem) return message(w[problem], w[`${problem}More`], <button type="button" onClick={turnOn} disabled={asking} className={light}>{asking ? w.turningOn : w.retry}</button>);

  if (joined && media)
    return <InCall w={w} call={call} media={media} mirror={facing === "user"} on={on} device={device ?? "computer"} toggle={toggle} flip={flip} leave={leave} />;

  const again = <button type="button" onClick={() => { setCall(null); void turnOn(); }} disabled={asking} className={outline}>{asking ? w.turningOn : w.again}</button>;
  if (call && !media) {
    if (call.phase === "moved") return message(w.moved, w.movedMore, again);
    if (call.phase === "busy") return message(w.busy, w.busyMore, again);
    if (call.phase === "refused") return message(w.refused, w.goneMore + email, again);
    return message(left ? w.left : w.ended, w.endedMore, again);
  }

  if (media)
    return frame(
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 lg:my-auto lg:flex-none lg:flex-row lg:items-center lg:gap-12">
        <div className={`relative min-h-64 flex-1 overflow-hidden bg-black ${device === "phone" ? "landscape:min-h-80" : "lg:aspect-video lg:flex-[3]"}`}>
          {media.video ? <Self track={media.video} className="absolute inset-0 size-full object-cover" /> : <p className="absolute inset-0 grid place-items-center p-8 text-center text-muted-dark">{w.noCamera}</p>}
        </div>
        <div className="lg:flex-[2]">
          <h1 className="text-2xl font-semibold tracking-[-0.03em]">{media.video ? w.check : w.title}</h1>
          <p className="mt-2 text-muted-dark">{w.heard}</p>
          <Loudness track={media.audio} />
          <p className="mt-5 border-l border-white pl-4 text-sm leading-relaxed text-pretty">{w.notice} {w.agree}</p>
          <button type="button" onClick={join} className={`${light} mt-5 w-full`}>{w.join}</button>
        </div>
      </div>,
    );

  return frame(
    <div className="mx-auto my-auto w-full max-w-xl py-6">
      <h1 className="text-4xl leading-[1.05] font-semibold tracking-[-0.04em] text-balance sm:text-5xl">{w.title}</h1>
      <p className="mt-5 text-lg leading-relaxed text-muted-dark">{w.intro}</p>
      <ul className="mt-8 border-t border-line-dark">
        {(device === "computer" ? w.tipsComputer : w.tips).map((tip) => <li key={tip} className="border-b border-line-dark py-3.5">{tip}</li>)}
      </ul>
      <p className="mt-6 text-sm leading-relaxed text-muted-dark">{w.notice}</p>
      <button type="button" onClick={turnOn} disabled={asking || !device} className={`${light} mt-6 w-full`}>{asking ? w.turningOn : w.turnOn}</button>
      <p className="mt-3 text-sm text-muted-dark">{w.ask}</p>
    </div>,
  );
}

function CopyLink({ w }: { w: Words }) {
  const [done, setDone] = useState(false);
  return (
    <>
      <button type="button" className={light} onClick={() => navigator.clipboard?.writeText(location.href).then(() => setDone(true), () => {})}>{done ? w.copied : w.copy}</button>
      <p className="w-full text-sm break-all text-muted-dark select-all" suppressHydrationWarning>{typeof location === "undefined" ? "" : location.href}</p>
    </>
  );
}

/** A bar that follows the microphone, so people know they can be heard. */
function Loudness({ track }: { track: MediaStreamTrack }) {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const context = new AudioContext();
    const listener = context.createAnalyser();
    listener.fftSize = 512;
    context.createMediaStreamSource(new MediaStream([track])).connect(listener);
    const samples = new Float32Array(listener.fftSize);
    let frame = 0;
    const draw = () => {
      listener.getFloatTimeDomainData(samples);
      const loud = Math.min(1, Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length) * 6);
      if (bar.current) bar.current.style.transform = `scaleX(${loud})`;
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(frame);
      void context.close();
    };
  }, [track]);
  return (
    <div className="mt-3 h-1.5 bg-line-dark" aria-hidden>
      <div ref={bar} className="h-full origin-left scale-x-0 bg-white" />
    </div>
  );
}

const icons = {
  mic: "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21",
  camera: "M3 6.5h12v11H3zM15 10.5l6-3.5v10l-6-3.5",
  flip: "M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5",
  leave: "M6 6l12 12M18 6L6 18",
};
function Control({ icon, label, off = false, strong = false, onClick }: { icon: keyof typeof icons; label: string; off?: boolean; strong?: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1.5 border px-1 text-xs transition-colors ${off || strong ? "border-white bg-white text-black" : "border-white/40 bg-ink/80 text-white hover:border-white"}`}>
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" aria-hidden>
        <path d={icons[icon]} />
        {off && <path d="M4 4l16 16" />}
      </svg>
      <span className="max-w-full truncate">{label}</span>
    </button>
  );
}

type InCallProps = { w: Words; call: CallState; media: Media; mirror: boolean; on: { camera: boolean; mic: boolean }; device: Device; toggle: (what: "camera" | "mic") => void; flip: () => void; leave: () => void };

function InCall({ w, call, media, mirror, on, device, toggle, flip, leave }: InCallProps) {
  const them = useRef<HTMLVideoElement>(null);
  const [silent, setSilent] = useState(false);
  const [asked, setAsked] = useState(false);
  const { remote, phase } = call;
  useEffect(() => {
    const video = them.current;
    if (!video) return;
    video.srcObject = remote;
    if (remote) video.play().then(() => setSilent(false), (error) => error.name === "NotAllowedError" && setSilent(true));
  }, [remote]);
  const showsThem = phase === "live" || phase === "reconnecting";
  const [title, more] =
    phase === "waiting" ? [w.waiting, call.there ? w.waitingMore : w.notHere]
    : phase === "joining" ? [w.joining, ""]
    : phase === "connecting" ? [w.connecting, ""]
    : phase === "reconnecting" ? [w.reconnecting, call.there ? w.reconnectingMore : w.away]
    : ["", ""];

  return (
    <div data-device={device} className="fixed inset-0 h-dvh overflow-hidden bg-black text-white select-none">
      <main id="main" tabIndex={-1} className="absolute inset-0 outline-none">
        <h1 className="sr-only">{w.title}</h1>
        {/* Their picture fills an upright phone. On a computer all of it shows. */}
        <video ref={them} playsInline autoPlay className={`absolute inset-0 size-full object-cover ${device === "computer" ? "landscape:object-contain" : ""} ${showsThem && call.shares.camera ? "" : "opacity-0"}`} />
        {/* While waiting, their own picture fills the screen. Then it moves to a corner. */}
        {on.camera && media.video && (
          <Self
            track={media.video}
            mirror={mirror}
            className={
              showsThem
                ? "absolute top-[max(1rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] aspect-[3/4] w-[clamp(5.5rem,24vw,9rem)] border border-white/60 object-cover landscape:aspect-video landscape:w-[clamp(9rem,17vw,16rem)]"
                : "absolute inset-0 size-full object-cover opacity-40"
            }
          />
        )}
        {phase === "live" && !call.shares.camera && <p className="absolute inset-0 grid place-items-center text-lg text-muted-dark">{w.theirCamera}</p>}
        <div role="status" className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 px-8 text-center">
          {title && (
            <div className={showsThem ? "mx-auto max-w-md bg-ink/80 p-5" : ""}>
              <p className="text-2xl font-semibold tracking-[-0.03em] text-balance sm:text-3xl">{title}</p>
              {more && <p className="mx-auto mt-3 max-w-md leading-relaxed text-pretty">{more}</p>}
            </div>
          )}
        </div>
        {phase === "live" && (call.weak || !call.shares.mic) && (
          <p className="absolute top-[max(1rem,env(safe-area-inset-top))] left-[max(1rem,env(safe-area-inset-left))] bg-ink/80 px-3 py-2 text-sm">{call.shares.mic ? w.weak : w.theirMic}</p>
        )}
        {silent && (
          <button type="button" onClick={() => them.current?.play().then(() => setSilent(false), () => {})} className={`${light} absolute top-1/2 left-1/2 -translate-1/2`}>{w.tapToHear}</button>
        )}
      </main>
      <div className="absolute inset-x-0 bottom-0 mx-auto max-w-lg px-[max(0.75rem,env(safe-area-inset-left))] pb-[max(1rem,env(safe-area-inset-bottom))]">
        {asked ? (
          <div className="bg-ink/90 p-4">
            <p className="mb-3 text-center">{w.sure}</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setAsked(false)} className={`${outline} flex-1`}>{w.stay}</button>
              <button type="button" onClick={leave} className={`${light} flex-1`}>{w.leave}</button>
            </div>
          </div>
        ) : (
          <div className="flex gap-2">
            <Control icon="mic" label={on.mic ? w.mute : w.unmute} off={!on.mic} onClick={() => toggle("mic")} />
            {media.video && <Control icon="camera" label={on.camera ? w.cameraOff : w.cameraOn} off={!on.camera} onClick={() => toggle("camera")} />}
            {device === "phone" && media.video && <Control icon="flip" label={w.flip} onClick={flip} />}
            <Control icon="leave" label={w.leave} onClick={() => setAsked(true)} />
          </div>
        )}
      </div>
    </div>
  );
}
