"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import type { SaveResult } from "@/lib/contractor";
import { FieldError } from "../FieldError";
import { inputClass, submitClass } from "../formStyles";

type Props = { action: (previous: SaveResult, form: FormData) => Promise<SaveResult>; first: boolean };

const fields = [
  { name: "code", label: "Setup code", type: "password", hint: "The SETUP_CODE you chose on Cloudflare.", autoComplete: "current-password", max: 300 },
  { name: "name", label: "Business name", type: "text", hint: "Shown on your website and in emails.", autoComplete: "organization", max: 60 },
  { name: "recruiterEmail", label: "Your email", type: "email", hint: "You’ll sign in with it. Candidates and contractors can see it.", autoComplete: "email", max: 254 },
  { name: "slogan", label: "Headline", type: "text", hint: "The big words on your home page. Leave it empty to use ours.", autoComplete: "off", max: 120 },
];

export function SetupForm({ action: setUp, first }: Props) {
  const [result, action, pending] = useActionState<SaveResult, FormData>(setUp, {});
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
      className="max-w-md space-y-6"
    >
      {fields.slice(0, first ? undefined : 1).map((f) => (
        <div key={f.name}>
          <label htmlFor={f.name} className="font-medium">{f.label}{f.name === "slogan" && <span className="font-normal text-muted"> (optional)</span>}</label>
          <input
            id={f.name}
            name={f.name}
            type={f.type}
            maxLength={f.max}
            autoComplete={f.autoComplete}
            required={f.name !== "slogan"}
            aria-invalid={errors[f.name] ? true : undefined}
            aria-describedby={`${errors[f.name] ? `${f.name}-error ` : ""}${f.name}-hint`}
            className={inputClass}
          />
          <p id={`${f.name}-hint`} className="mt-1.5 text-sm text-muted">{f.hint}</p>
          {errors[f.name] && <FieldError id={`${f.name}-error`}>{errors[f.name]}</FieldError>}
        </div>
      ))}
      <p role="alert" className="bg-black px-4 py-3 font-medium text-white empty:hidden">{pending ? "" : result?.message}</p>
      <button type="submit" disabled={pending} className={submitClass}>{pending ? "Checking…" : first ? "Finish Setup" : "Sign In"}</button>
    </form>
  );
}
