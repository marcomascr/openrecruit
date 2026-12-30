import { findAvailability } from "@/app/admin/call-actions";
import { availabilityNames } from "@/lib/application";
import type { Call } from "@/lib/calls";
import { formatDay } from "@/lib/format";
import { ActionButton } from "./ActionButton";

/** Whether they can take a job, from the newest call where it came up. `calls` is newest first. */
export function AvailabilityPanel({ applicantId, calls }: { applicantId: number; calls: Call[] }) {
  const call = calls.find((c) => c.availability && c.availability.status !== "unclear");
  const found = call?.availability;
  const unread = calls.some((c) => !c.availability);
  return (
    <section aria-labelledby="availability-title">
      <h2 id="availability-title" className="text-lg font-semibold tracking-[-0.02em]">Availability</h2>
      {call && found ? (
        <div className="mt-3 wrap-anywhere">
          <p className="font-semibold">{availabilityNames[found.status]}</p>
          {found.detail && <p>{found.detail}</p>}
          <p className="mt-1 text-sm leading-relaxed text-muted">{found.quote ? <>They said on {formatDay(call.startedAt)}: “{found.quote}”</> : <>From the call on {formatDay(call.startedAt)}. Read the transcript for their words.</>}</p>
        </div>
      ) : (
        <p className="mt-3 text-muted">{!calls.length ? "No calls yet" : unread ? "Not checked yet" : "Didn’t come up clearly on a call"}</p>
      )}
      {unread && (
        <div className="mt-3">
          {found && <p className="mb-2 text-sm">Some calls haven’t been checked yet.</p>}
          <ActionButton action={findAvailability.bind(null, applicantId)} label="Check transcripts" busy="Reading the calls…" />
        </div>
      )}
    </section>
  );
}
