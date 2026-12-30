"use client";

import { useSyncExternalStore } from "react";

const everyFewSeconds = (check: () => void) => {
  const timer = setInterval(check, 5_000);
  return () => clearInterval(timer);
};

/** What the applicant's clock says now, so nobody is called at a bad hour. */
export function TheirTime({ zone }: { zone: string }) {
  const now = useSyncExternalStore(
    everyFewSeconds,
    () => new Date().toLocaleTimeString("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit", timeZoneName: "short" }),
    () => "",
  );
  return (
    <p className="text-sm leading-tight whitespace-nowrap">
      <span className="block text-muted">Their time</span>
      <span className="font-medium tabular-nums">{now || "\u00a0"}</span>
    </p>
  );
}
