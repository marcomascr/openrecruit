"use client";

import { useOptimistic, useState, useTransition } from "react";
import { changeStatus } from "@/app/admin/actions";
import { statuses, type Status } from "@/lib/application";
import { Picker } from "./Picker";

export const statusOptions = Object.entries(statuses).map(([value, label]) => ({ value, label }));

/** Saves as soon as a new status is chosen, and goes back if saving fails. */
export function StatusSelect({ id, name, status, className = "" }: { id: number; name: string; status: Status; className?: string }) {
  const [shown, setShown] = useOptimistic(status);
  const [failed, setFailed] = useState(false);
  const [, startTransition] = useTransition();
  return (
    <>
      <Picker
        label={`Status for ${name}`}
        value={shown}
        options={statusOptions}
        onChange={(value) => {
          const next = value as Status;
          startTransition(async () => {
            setShown(next);
            setFailed(false);
            try {
              await changeStatus([id], next);
            } catch {
              setFailed(true);
            }
          });
        }}
        className={`w-28 ${className}`}
      />
      {failed && <p role="alert" className="mt-1 text-sm font-medium">Not saved. Try again.</p>}
    </>
  );
}
