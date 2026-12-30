import "server-only";
import type { Application } from "./application";
import data from "./data/time-zones.json";

const zones: Record<string, string> = {
  E: "America/New_York",
  C: "America/Chicago",
  M: "America/Denver",
  P: "America/Los_Angeles",
  A: "America/Phoenix",
  K: "America/Anchorage",
  H: "Pacific/Honolulu",
};

/** Where someone's clock is set, or null when their location doesn't settle it. See scripts/build-time-zones.py. */
export function timeZoneOf({ state, zip }: Pick<Application, "state" | "zip">) {
  const whole = (data.states as Record<string, string>)[state];
  if (whole) return zones[whole];
  const area = zip && (data.zips as Record<string, string | Record<string, string>>)[zip.slice(0, 3)];
  if (!area || !zip) return null;
  if (typeof area === "string") return zones[area];
  const end = zip.slice(3);
  const found = Object.entries(area).find(([, ends]) => ends.match(/../g)?.includes(end));
  return found ? zones[found[0]] : null;
}
