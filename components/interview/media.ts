import { cameraWish, soundWish } from "@/lib/video-call";

export type Media = { audio: MediaStreamTrack; video: MediaStreamTrack | null };
export type MediaProblem = "denied" | "taken" | "none";

/** Turns on the microphone and camera. A missing camera is fine, a missing microphone isn't. */
export async function getMedia(facing: "user" | "environment" = "user"): Promise<Media | MediaProblem> {
  const get = (c: MediaStreamConstraints) => navigator.mediaDevices.getUserMedia(c);
  let failed: unknown;
  // One question for both first. Then sound only, for people without a working camera.
  for (const video of [cameraWish(facing), false] as const) {
    try {
      const stream = await get({ audio: soundWish, video });
      return { audio: stream.getAudioTracks()[0], video: stream.getVideoTracks()[0] ?? null };
    } catch (error) {
      failed = error;
    }
  }
  const name = (failed as Error | null)?.name;
  return name === "NotAllowedError" || name === "SecurityError" ? "denied" : name === "NotFoundError" || name === "OverconstrainedError" ? "none" : "taken";
}

export const stopMedia = (media: Media | null) => {
  media?.audio.stop();
  media?.video?.stop();
};
