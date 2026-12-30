"use client";

import { useEffect, useRef, useState } from "react";
import { cameraWish, isOver, soundWish, VideoCall, type CallState } from "@/lib/video-call";
import { getMedia, stopMedia, type Media, type MediaProblem } from "./media";
import { Self } from "./Picture";

/** What the Mac app can ask this page to do. Its buttons are in the app, so they look and work like the rest of it. */
type Controls = { admit(): void; end(): void; leave(): void; share(camera: boolean, mic: boolean): void; use(kind: "audio" | "video", id: string): void; retry(): void };
declare global {
  interface Window {
    interview?: Controls;
    webkit?: { messageHandlers?: { interview?: { postMessage(message: unknown): void } } };
  }
}
const tell = (message: Record<string, unknown>) => window.webkit?.messageHandlers?.interview?.postMessage(message);

/** Sends both voices to the app separately, so it knows who said what. They go to the app on this Mac and nowhere else. */
class Ears {
  private context = new AudioContext();
  private ready = this.context.audioWorklet.addModule("/interview-audio.js");
  private open = new Map<string, () => void>();

  async listen(who: "host" | "guest", track: MediaStreamTrack | null) {
    this.open.get(who)?.();
    this.open.delete(who);
    if (!track) return;
    let stopped = false;
    this.open.set(who, () => (stopped = true));
    await this.ready;
    if (stopped) return;
    void this.context.resume();
    const source = this.context.createMediaStreamSource(new MediaStream([track]));
    const node = new AudioWorkletNode(this.context, "interview-audio", { numberOfOutputs: 0 });
    node.port.onmessage = ({ data }: MessageEvent<ArrayBuffer>) => tell({ sound: btoa(String.fromCharCode(...new Uint8Array(data))), who, rate: this.context.sampleRate });
    source.connect(node);
    this.open.set(who, () => {
      node.port.onmessage = null;
      source.disconnect();
    });
  }

  close() {
    this.open.forEach((stop) => stop());
    void this.context.close();
  }
}

/** The interviewer's side: only the pictures. */
export function HostRoom({ token }: { token: string }) {
  const [media, setMedia] = useState<Media | null>(null);
  const [call, setCall] = useState<CallState | null>(null);
  const [camera, setCamera] = useState(true);
  const them = useRef<HTMLVideoElement>(null);
  const ears = useRef<Ears | null>(null);

  useEffect(() => {
    const key = location.hash.slice(1);
    let mine: Media | null = null;
    let line: VideoCall | null = null;
    let done = false;
    ears.current = new Ears();

    const devices = async () => {
      const all = await navigator.mediaDevices.enumerateDevices();
      tell({ devices: all.filter((d) => d.kind !== "audiooutput" && d.deviceId && d.label).map((d) => ({ kind: d.kind === "audioinput" ? "audio" : "video", id: d.deviceId, name: d.label })) , audio: mine?.audio.getSettings().deviceId ?? "", video: mine?.video?.getSettings().deviceId ?? "" });
    };
    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) return tell({ problem: "none" satisfies MediaProblem });
      const got = await getMedia();
      if (typeof got === "string") return tell({ problem: got });
      if (done) return stopMedia(got);
      mine = got;
      setMedia(got);
      tell({ problem: null, camera: !!got.video });
      void ears.current?.listen("host", got.audio);
      void devices();
      line = new VideoCall({ token, role: "host", id: "host", device: "computer", key }, got, (state) => {
        setCall(state);
        tell({ phase: state.phase, there: state.there, device: state.guest?.device ?? null, admitted: state.guest?.admitted ?? false, weak: state.weak, theirCamera: state.shares.camera, theirMic: state.shares.mic });
        if (isOver(state.phase)) stopMedia(mine);
      });
    };
    window.interview = {
      admit: () => line?.admit(),
      end: () => line?.end(),
      leave: () => {
        line?.stop("ended");
        stopMedia(mine);
      },
      share: (camera, mic) => {
        if (!mine) return;
        mine.audio.enabled = mic;
        if (mine.video) mine.video.enabled = camera;
        setCamera(camera);
        line?.share({ camera: camera && !!mine.video, mic });
      },
      use: async (kind, id) => {
        if (!mine) return;
        const wish = { ...(kind === "audio" ? soundWish : cameraWish()), facingMode: undefined, deviceId: { exact: id } };
        const track = (await navigator.mediaDevices.getUserMedia({ [kind]: wish }).catch(() => null))?.getTracks()[0];
        if (!track) return tell({ problem: "taken" satisfies MediaProblem });
        const old = mine[kind];
        track.enabled = old?.enabled ?? true;
        mine = { ...mine, [kind]: track };
        await line?.use(kind, track);
        old?.stop();
        setMedia(mine);
        if (kind === "audio") void ears.current?.listen("host", track);
        void devices();
      },
      retry: () => {
        if (!mine) void start();
      },
    };
    navigator.mediaDevices?.addEventListener("devicechange", devices);
    void start();
    return () => {
      done = true;
      navigator.mediaDevices?.removeEventListener("devicechange", devices);
      line?.stop();
      stopMedia(mine);
      ears.current?.close();
      delete window.interview;
    };
  }, [token]);

  const remote = call?.remote ?? null;
  useEffect(() => {
    const video = them.current;
    if (!video) return;
    video.srcObject = remote;
    if (remote) video.play().catch(() => {});
    void ears.current?.listen("guest", remote?.getAudioTracks()[0] ?? null);
  }, [remote]);

  const showsThem = (call?.phase === "live" || call?.phase === "reconnecting") && call.shares.camera;
  // The app gives a tall picture a tall space, and a wide one a wide space.
  const shape = () => them.current?.videoWidth && tell({ wide: them.current.videoWidth, high: them.current.videoHeight });
  return (
    <main id="main" className="fixed inset-0 overflow-hidden bg-black">
      <h1 className="sr-only">Video interview</h1>
      <video ref={them} playsInline autoPlay onLoadedMetadata={shape} onResize={shape} className={`absolute inset-0 size-full object-contain ${showsThem ? "" : "opacity-0"}`} />
      {camera && media?.video && <Self track={media.video} className={showsThem ? "absolute top-3 right-3 aspect-video w-[clamp(7rem,28%,13rem)] rounded-lg object-cover" : "absolute inset-0 size-full object-cover opacity-40"} />}
    </main>
  );
}
