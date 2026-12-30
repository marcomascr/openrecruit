/** The call happening now, kept only while it matters. */
export type LiveCall = { id: string; phone: string; direction: "incoming" | "outgoing"; state: "ringing" | "talking" | "ended"; at: string };
export type CallEvent = { type: string; id: string; at: string; direction?: "incoming" | "outgoing"; phone?: string };

export const callEvents = ["call.ringing", "call.answered", "call.completed"];
const RINGS_FOR = 2 * 60_000;
const LASTS_FOR = 3 * 3_600_000;

/** What the current call becomes after an event. Quo may send them late or out of order. The same object means nothing changed. */
export function nextCall(now: LiveCall | null, event: CallEvent, time = Date.now()): LiveCall | null {
  const same = now?.id === event.id;
  if (event.type === "call.completed") return same && now.state !== "ended" ? { ...now, state: "ended" } : now;
  if (same) return event.type === "call.answered" && now.state === "ringing" ? { ...now, state: "talking" } : now;
  // A late delivery about an older call must not replace the one going on.
  if (!event.phone || time - Date.parse(event.at) > (event.type === "call.ringing" ? RINGS_FOR : LASTS_FOR)) return now;
  if (now && now.state !== "ended" && Date.parse(now.at) > Date.parse(event.at)) return now;
  return { id: event.id, phone: event.phone, direction: event.direction ?? "incoming", state: event.type === "call.answered" ? "talking" : "ringing", at: event.at };
}

/** Nothing when it's over, or when the end was never heard about. */
export function currentCall(call: LiveCall | null, time = Date.now()) {
  if (!call || call.state === "ended") return null;
  return time - Date.parse(call.at) < (call.state === "ringing" ? RINGS_FOR : LASTS_FOR) ? call : null;
}
