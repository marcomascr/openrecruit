import type { Activity, Applicant } from "@/lib/applicants";
import type { Call, Line } from "@/lib/calls";
import { formatMoment } from "@/lib/format";
import { timelineOf } from "@/lib/timeline";

export const speakers: Record<Line["speaker"], string> = { applicant: "Candidate", recruiter: "You", unknown: "Not identified" };
/** For quotes, which can also come from the resume they sent. */
export const quoted = { ...speakers, file: "Resume file" };

/** Everything that has happened with one person, newest first. `applications` is newest first too. */
export function Timeline({ applications, activity, calls }: { applications: Applicant[]; activity: Activity[]; calls: Call[] }) {
  return (
    <ol className="divide-y divide-line">
      {timelineOf(applications, activity, calls).map(({ key, type, at, author, summary, detail, lines }) => (
        <li key={key} className="py-3 sm:grid sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:gap-x-4">
          <p className="font-medium">{type}</p>
          <div className="min-w-0">
            {detail || lines ? (
              <details className="group">
                <summary className="flex cursor-pointer items-baseline gap-2">
                  <span className="min-w-0 truncate group-open:text-muted">{summary}</span>
                  <span className="shrink-0 text-sm underline underline-offset-4 group-open:hidden">Show</span>
                  <span className="hidden shrink-0 text-sm underline underline-offset-4 group-open:inline">Hide</span>
                </summary>
                <div className="mt-2 leading-relaxed wrap-anywhere whitespace-pre-line">{lines ? <Transcript lines={lines} /> : detail}</div>
              </details>
            ) : (
              <p className="wrap-anywhere">{summary}</p>
            )}
            <p className="mt-0.5 text-sm wrap-anywhere text-muted"><time dateTime={at}>{formatMoment(at)}</time>{author && `, ${author}`}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Transcript({ lines }: { lines: Line[] }) {
  return (
    <ol className="max-h-112 overflow-y-auto text-sm" tabIndex={0} aria-label="Transcript">
      {lines.map((line, i) => (
        <li key={i} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-1.5">
          <span className="text-muted">{speakers[line.speaker]}</span>
          <span>{line.text}</span>
        </li>
      ))}
    </ol>
  );
}
