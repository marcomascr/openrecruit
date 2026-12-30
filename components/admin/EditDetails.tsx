"use client";

import { useRef, useState } from "react";
import type { Applicant } from "@/lib/applicants";
import type { FormResult } from "@/lib/application";
import { ApplicationForm } from "../ApplicationForm";

type Props = {
  applicant: Applicant;
  states: { code: string; name: string }[];
  save: (previous: FormResult, form: FormData) => Promise<FormResult>;
};

/** A link that opens the applicant's details in the application form. */
export function EditDetails({ applicant, states, save }: Props) {
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setMessage("");
          setEditing(true);
          dialog.current?.showModal();
        }}
        className="min-h-11 cursor-pointer text-sm underline underline-offset-4"
      >
        Edit details
      </button>
      <span role="status" className="ml-3 text-sm text-muted">{message}</span>
      <dialog
        ref={dialog}
        aria-labelledby="edit-title"
        // The form is only there while editing, so closing discards what was typed.
        onClose={() => setEditing(false)}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[min(56rem,calc(100%-2rem))] overflow-y-auto overscroll-contain bg-white p-5 text-black backdrop:bg-black/60 sm:p-8"
      >
        <h2 id="edit-title" className="mb-5 text-xl font-semibold tracking-[-0.02em]">Edit details</h2>
        {editing && (
          <ApplicationForm
            states={states}
            saved={applicant}
            canEditEmail
            onCancel={close}
            action={async (previous, form) => {
              const result = await save(previous, form);
              if (result.saved) {
                setMessage(result.message ?? "");
                close();
              }
              return result;
            }}
          />
        )}
      </dialog>
    </>
  );
}
