"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef } from "react";
import { leaveContact, type ContactResult } from "@/app/(orientation)/actions";
import type { SectionId } from "@/content/orientation/types";
import { ui } from "@/content/orientation/ui";
import { text, type Locale } from "@/lib/text";
import { PhoneField } from "../ContactFields";
import { FieldError } from "../FieldError";
import { inputClass, submitClass } from "../formStyles";
import { save } from "./progress";

/** Asks for a name, phone number and ZIP code. Never required, and only asked once. */
export function ContactPanel({ locale, done, asked }: { locale: Locale; done: SectionId[]; asked: boolean }) {
  const say = ui[locale].contact;
  const [result, action, pending] = useActionState<ContactResult, FormData>(leaveContact.bind(null, locale, done), {});
  const form = useRef<HTMLFormElement>(null);
  const answered = () => save((s) => ({ ...s, asked: true }));

  useEffect(() => {
    if (result.saved) answered();
    else if (result.errors) form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [result]);

  if (result.saved) return <p role="status" className="mt-6 border-2 border-black px-4 py-3.5 font-semibold">{say.saved}</p>;
  if (asked) return null;

  const errors = result.errors ?? {};
  const field = (name: "name" | "zip") => ({
    id: name,
    name,
    required: true,
    "aria-invalid": errors[name] ? (true as const) : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });

  return (
    <section aria-labelledby="contact-title" className="mt-7 border border-black p-4 sm:p-6">
      <h2 id="contact-title" className="text-xl font-semibold tracking-[-0.025em]">{say.heading}</h2>
      <p className="mt-2 leading-relaxed">{say.why}</p>
      <form
        ref={form}
        action={action}
        noValidate
        onSubmit={(event) => {
          // Submitting by hand keeps the answers in place when something needs fixing.
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          startTransition(() => action(data));
        }}
        className="mt-5 grid gap-4"
      >
        <div>
          <label htmlFor="name" className="font-medium">{say.name}</label>
          <input {...field("name")} autoComplete="name" maxLength={120} className={inputClass} />
          {errors.name && <FieldError id="name-error">{errors.name}</FieldError>}
        </div>
        <PhoneField error={errors.phone} result={result} locale={locale} />
        <div>
          <label htmlFor="zip" className="font-medium">{text[locale].form.zip}</label>
          <input {...field("zip")} inputMode="numeric" autoComplete="postal-code" maxLength={10} className={`${inputClass} max-w-40 tabular-nums`} />
          {errors.zip && <FieldError id="zip-error">{errors.zip}</FieldError>}
        </div>
        <div hidden>
          <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
        </div>
        <p className="text-sm text-muted">
          {say.privacy[0]} <Link href="/privacy" target="_blank" className="inline-flex min-h-11 items-center text-black underline underline-offset-4">{say.privacy[1]}</Link>{say.privacy[2]}
        </p>
        <p role="alert" className="bg-black px-4 py-3 font-medium text-white empty:hidden">{pending ? "" : result.message}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button type="submit" disabled={pending} className={submitClass}>{pending ? say.submitting : say.submit}</button>
          <button type="button" onClick={answered} disabled={pending} className="min-h-12 w-full cursor-pointer px-4 underline underline-offset-4 sm:w-auto">{say.skip}</button>
        </div>
      </form>
    </section>
  );
}
