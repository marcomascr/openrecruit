import type { Activity, Applicant } from "./applicants";
import { formatPlace, isStatus, statuses, summarize } from "./application";
import { formatPhone } from "./contact";
import { formatSource } from "./source";
import { readCheck, TDLR } from "./tdlr";

const LONG = 160;

export type Entry = { key: string; type: string; at: string; author?: string; summary: string; detail?: string };

/** Everything that has happened with one person, newest first. `applications` is newest first too. */
export const timelineOf = (applications: Applicant[], activity: Activity[]): Entry[] =>
  [
    ...activity.map(fromActivity),
    ...applications.map((a, i) => fromApplication(a, i, applications.length)),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

function fromActivity({ id, created_at: at, admin, kind, body }: Activity): Entry {
  const entry = { key: `activity-${id}`, at, author: admin ?? "Candidate" };
  if (kind === "status") {
    const [from, to] = body.split(">").map((s) => (isStatus(s) ? statuses[s] : s));
    return { ...entry, type: "Status", summary: `${from} to ${to}` };
  }
  if (kind === "edit" && admin === TDLR) return { ...entry, type: "License", summary: readCheck({ body, created_at: at }).summary, detail: body };
  const lines = body.split("\n");
  if (kind === "edit") {
    if (lines.length === 1) return { ...entry, type: "Details", summary: body };
    const changed = lines.map((l) => l.slice(0, l.indexOf(":")));
    return { ...entry, type: "Details", summary: `Changed: ${changed.join(", ")}`, detail: body };
  }
  return { ...entry, type: "Note", summary: lines[0], detail: lines.length > 1 || body.length > LONG ? body : undefined };
}

function fromApplication(a: Applicant, index: number, total: number): Entry {
  const source = formatSource(a);
  return {
    key: `application-${a.id}`,
    type: "Application",
    at: a.createdAt,
    summary: `${index < total - 1 ? "Applied again" : "Applied"}${source ? `. Source: ${source}` : ""}`,
    // The page already shows the newest answers. Earlier ones may differ.
    detail: index > 0 ? [a.name, formatPhone(a.phone), formatPlace(a), summarize(a)].join("\n") : undefined,
  };
}
