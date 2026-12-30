"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { formatPhone } from "@/lib/contact";
import type { Field, SaveResult } from "@/lib/contractor";
import { FieldError } from "../FieldError";
import { inputClass, submitClass } from "../formStyles";

type Save = (previous: SaveResult, form: FormData) => Promise<SaveResult>;
type Props = { open: string; title: string; save: Save; fields: Field[]; submit: string; look?: "primary" | "small" | "link" };

const looks = {
  primary: "inline-flex min-h-9 items-center border border-black bg-black px-3.5 text-[0.8125rem] font-medium text-white transition-colors hover:bg-white hover:text-black",
  small: "inline-flex min-h-9 items-center border border-black px-3.5 text-[0.8125rem] font-medium transition-colors hover:bg-black hover:text-white",
  link: "min-h-11 text-sm underline underline-offset-4",
};

/** A button that opens a short form. Closing it discards what was typed. */
export function FormDialog({ open, title, save, fields, submit, look = "small" }: Props) {
  const [editing, setEditing] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  return (
    <>
      <button type="button" onClick={() => { setEditing(true); dialog.current?.showModal(); }} className={`cursor-pointer ${looks[look]}`}>{open}</button>
      <dialog ref={dialog} aria-label={title} onClose={() => setEditing(false)} className="m-auto max-h-[calc(100dvh-2rem)] w-[min(44rem,calc(100%-2rem))] overflow-y-auto overscroll-contain bg-white p-5 text-left text-black backdrop:bg-black/60 sm:p-8">
        <h2 className="mb-5 text-xl font-semibold tracking-[-0.02em]">{title}</h2>
        {editing && <Fields save={save} fields={fields} submit={submit} close={close} />}
      </dialog>
    </>
  );
}

function Fields({ save, fields, submit, close }: { save: Save; fields: Field[]; submit: string; close: () => void }) {
  const [result, action, pending] = useActionState<SaveResult, FormData>(async (previous, data) => {
    const next = await save(previous, data);
    if (next?.saved) close();
    return next;
  }, {});
  const form = useRef<HTMLFormElement>(null);
  const errors = result?.errors ?? {};
  useEffect(() => {
    if (result?.errors) form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [result]);

  return (
    <form
      ref={form}
      noValidate
      action={action}
      // Sent by hand, because React clears a form after its action, even when something needs fixing.
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => action(data));
      }}
    >
      <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
        {fields.map((f) => {
          const id = `field-${f.name}`;
          const shared = {
            id,
            name: f.name,
            defaultValue: f.value,
            required: f.required,
            "aria-invalid": errors[f.name] ? true : undefined,
            "aria-describedby": [errors[f.name] && `${id}-error`, f.hint && `${id}-hint`].filter(Boolean).join(" ") || undefined,
            className: inputClass,
          } as const;
          return (
            <div key={f.name} className={f.wide ? "sm:col-span-2" : ""}>
              <label htmlFor={id} className="font-medium">{f.label}{!f.required && f.type !== "select" && <span className="font-normal text-muted"> (optional)</span>}</label>
              {f.type === "select" ? (
                <select {...shared}>{Object.entries(f.options ?? {}).sort(([a], [b]) => Number(a) - Number(b) || 0).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
              ) : f.type === "textarea" ? (
                <textarea {...shared} rows={4} maxLength={f.max} className={`${inputClass} py-3`} />
              ) : (
                <input
                  {...shared}
                  type={f.type ?? "text"}
                  autoComplete="off"
                  {...(f.type === "number" ? { min: 0, max: f.max, inputMode: "numeric" as const } : { maxLength: f.max })}
                  {...(f.name === "zip" ? { inputMode: "numeric" as const } : {})}
                  onBlur={f.type === "tel" ? (event) => { event.target.value = event.target.value.trim() && formatPhone(event.target.value); } : undefined}
                />
              )}
              {f.hint && <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">{f.hint}</p>}
              {errors[f.name] && <FieldError id={`${id}-error`}>{errors[f.name]}</FieldError>}
            </div>
          );
        })}
      </div>
      <p role="alert" className="mt-6 bg-black px-4 py-3 font-medium text-white empty:hidden">{pending ? "" : result?.message}</p>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
        <button type="submit" disabled={pending} className={submitClass}>{pending ? "Saving…" : submit}</button>
        <button type="button" onClick={close} disabled={pending} className="min-h-12 cursor-pointer underline underline-offset-4">Cancel</button>
      </div>
    </form>
  );
}
