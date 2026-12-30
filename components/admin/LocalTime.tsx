"use client";

import { useSyncExternalStore } from "react";

const format = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" });
const never = () => () => {};

/** The reader's own time zone, such as "CT". */
export function LocalZone() {
  const zone = useSyncExternalStore(never, () => new Intl.DateTimeFormat("en-US", { timeZoneName: "shortGeneric" }).formatToParts().find((p) => p.type === "timeZoneName")?.value ?? "", () => "");
  return zone && `, ${zone}`;
}

/** A time in the time zone of whoever is looking. The server can't know it, so it appears once the page loads. */
export function LocalTime({ iso }: { iso: string }) {
  const shown = useSyncExternalStore(never, () => format.format(new Date(iso)), () => "");
  return <time dateTime={iso}>{shown || "\u00a0"}</time>;
}
