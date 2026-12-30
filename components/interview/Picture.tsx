"use client";

import { useEffect, useMemo, useRef } from "react";

/** Your own picture. Shown like a mirror, unless it's the camera on the back of the phone. */
export function Self({ track, mirror = true, className = "" }: { track: MediaStreamTrack | null; mirror?: boolean; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const stream = useMemo(() => (track ? new MediaStream([track]) : null), [track]);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.srcObject = stream;
    if (stream) video.play().catch(() => {});
  }, [stream]);
  return <video ref={ref} muted playsInline autoPlay aria-hidden className={`${mirror ? "-scale-x-100" : ""} ${className}`} />;
}
