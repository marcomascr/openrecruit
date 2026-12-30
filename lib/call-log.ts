import type { Line } from "./calls";

/** One call from Quo, in either direction. */
export type LoggedCall = { id: string; direction: string; status: string; createdAt: string; answeredAt: string | null; duration: number };
/** "missed" is a call from them that nobody took. "unsure" was answered, but there are no words to tell a person from a machine. */
export type Outcome = "talked" | "voicemail" | "noAnswer" | "missed" | "unsure";
export type CallSummary = { outcome: Outcome; at: string; duration: number; tries: number; callBack: boolean };

const GREETING = /voice ?mail|at the tone|after the (tone|beep)|record(ing)? your (message|name)|leave (me |us |your |a )+message|forwarded to|(can[’']?t|cannot|unable to) (take|answer) your call|trying to reach is not available|buz[oó]n|despu[eé]s del tono|deje (su|un) mensaje/i;

/** Quo counts voicemail as answered, so the words decide. */
export function outcomeOf(call: LoggedCall, lines: Line[] | null): Outcome {
  if (!call.answeredAt) return call.direction === "incoming" ? "missed" : "noAnswer";
  if (!lines?.length) return "unsure";
  const them = lines.filter((l) => l.speaker !== "recruiter");
  if (!them.length) return "unsure";
  // Machines say it right away. Someone may say something like it later in a real talk.
  if (call.direction !== "incoming" && GREETING.test(them.slice(0, 2).map((l) => l.text).join(" "))) return "voicemail";
  return "talked";
}

/** What happened with one person. `calls` can be in any order. Null when none is finished. */
export function summarizeCalls(calls: LoggedCall[], linesOf: (id: string) => Line[] | null): CallSummary | null {
  const done = calls
    .filter((c) => !["queued", "initiated", "ringing", "in-progress"].includes(c.status))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((c) => ({ ...c, outcome: outcomeOf(c, linesOf(c.id)) }));
  if (!done.length) return null;
  const talk = done.findIndex((c) => c.outcome === "talked");
  const since = talk < 0 ? done : done.slice(0, talk);
  // Someone who called and got nobody comes before anything tried after that.
  const shown = since.find((c) => c.outcome === "missed") ?? done[0];
  return { outcome: shown.outcome, at: shown.createdAt, duration: shown.duration, tries: since.filter((c) => c.direction !== "incoming").length, callBack: since.length > 0 };
}
