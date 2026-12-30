"use client";

import { useRef, useState, useTransition } from "react";
import { finishCall, scheduleCall, type CallResult } from "@/app/admin/call-actions";
import type { ScheduledCall } from "@/lib/calls";
import { LocalTime, LocalZone } from "./LocalTime";

const control = "mt-1.5 block min-h-11 w-full rounded-none border border-[#767676] bg-white px-3 text-base sm:text-sm";

export function ScheduleForm({ applicantId }: { applicantId: number }) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<CallResult | null>(null);
  const form = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={form}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const local = new Date(String(data.get("at")));
        data.set("at", Number.isNaN(local.getTime()) ? "" : local.toISOString());
        startTransition(async () => {
          const outcome = await scheduleCall(applicantId, data).catch(() => ({ ok: false, message: "The call wasn’t scheduled. Try again." }));
          setResult(outcome);
          if (outcome.ok) form.current?.reset();
        });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
        <div>
          <label htmlFor="call-at" className="text-sm font-medium">Date and time <span className="font-normal text-muted">(your time<LocalZone />)</span></label>
          <input id="call-at" name="at" type="datetime-local" required className={control} />
        </div>
        <div>
          <label htmlFor="call-note" className="text-sm font-medium">About <span className="font-normal text-muted">(optional)</span></label>
          <input id="call-note" name="note" maxLength={500} autoComplete="off" className={control} />
        </div>
      </div>
      <button type="submit" disabled={pending} className="mt-3 min-h-11 cursor-pointer border border-black px-4 text-sm font-medium transition-colors hover:bg-black hover:text-white disabled:opacity-60">
        {pending ? "Scheduling…" : "Schedule call"}
      </button>
      <p role="status" className={`mt-2 text-sm empty:hidden ${result?.ok ? "text-muted" : "font-semibold"}`}>{result?.message}</p>
    </form>
  );
}

/** One scheduled call, with everything there is to do about it. */
export function ScheduledCallRow({ call, children }: { call: ScheduledCall; children?: React.ReactNode }) {
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  const finish = (outcome: "done" | "cancel") =>
    startTransition(async () => {
      setFailed(false);
      await finishCall(call.id, outcome).catch(() => setFailed(true));
    });
  const button = "min-h-9 cursor-pointer underline underline-offset-4 disabled:opacity-60";
  return (
    <li className="border-b border-line py-3">
      <p className="font-medium">{call.kind === "reminder" && "Reminder: "}<LocalTime iso={call.at} /></p>
      {children}
      {call.note && <p className="break-words text-muted">{call.note}</p>}
      <div className="mt-1 flex flex-wrap items-center gap-x-5 text-sm">
        <button type="button" disabled={pending} onClick={() => finish("done")} className={button}>Mark as done</button>
        <a href={`/admin/calendar/${call.id}`} className="inline-flex min-h-9 items-center underline underline-offset-4">Add to my calendar</a>
        <button type="button" disabled={pending} onClick={() => finish("cancel")} className={button}>Remove</button>
        {failed && <span role="alert" className="font-semibold">Not saved. Try again.</span>}
      </div>
    </li>
  );
}
