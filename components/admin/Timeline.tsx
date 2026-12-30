import type { Activity, Applicant } from "@/lib/applicants";
import { formatMoment } from "@/lib/format";
import { timelineOf } from "@/lib/timeline";

/** Everything that has happened with one person, newest first. `applications` is newest first too. */
export function Timeline({ applications, activity }: { applications: Applicant[]; activity: Activity[] }) {
  return (
    <ol className="divide-y divide-line">
      {timelineOf(applications, activity).map(({ key, type, at, author, summary, detail }) => (
        <li key={key} className="py-3 sm:grid sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:gap-x-4">
          <p className="font-medium">{type}</p>
          <div className="min-w-0">
            {detail ? (
              <details className="group">
                <summary className="flex cursor-pointer items-baseline gap-2">
                  <span className="min-w-0 truncate group-open:text-muted">{summary}</span>
                  <span className="shrink-0 text-sm underline underline-offset-4 group-open:hidden">Show</span>
                  <span className="hidden shrink-0 text-sm underline underline-offset-4 group-open:inline">Hide</span>
                </summary>
                <div className="mt-2 leading-relaxed wrap-anywhere whitespace-pre-line">{detail}</div>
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
