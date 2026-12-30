"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { isLanguage, languageNames, MAX_YEARS, type Application, type Field, type FormResult } from "@/lib/application";
import { addSource } from "@/lib/source";
import { text, type Locale } from "@/lib/text";
import { EmailField, PhoneField } from "./ContactFields";
import { FieldError } from "./FieldError";
import { inputClass as input, submitClass } from "./formStyles";
import { ZipField } from "./ZipField";

const tileClass =
  // Highlighted when the question was missed, until something is chosen.
  "group-[[data-invalid]:not(:has(:checked))]:border-black group-[[data-invalid]:not(:has(:checked))]:bg-paper group-[[data-invalid]:not(:has(:checked))]:ring-2 group-[[data-invalid]:not(:has(:checked))]:ring-black flex min-h-12 cursor-pointer items-center gap-3 border border-[#767676] px-3.5 has-checked:border-black has-checked:bg-black! has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-black";

type Props = {
  states: { code: string; name: string }[];
  action: (previous: FormResult, form: FormData) => Promise<FormResult>;
  /** The saved record, when a signed-in applicant is editing it. */
  saved?: Application;
  /** For admins, who add people and correct their address. Applicants can't change it, because they sign in with it. */
  canEditEmail?: boolean;
  /** Adds a Cancel button that discards what was typed. */
  onCancel?: () => void;
  locale?: Locale;
};

/** The application form, used both to apply and to edit a saved application. */
export function ApplicationForm({ states, action: submit, saved, canEditEmail = false, onCancel, locale = "en" }: Props) {
  const say = text[locale].form;
  const [result, action, pending] = useActionState<FormResult, FormData>(submit, {});
  const [licensed, setLicensed] = useState<"yes" | "no" | "unknown" | null>(!saved ? null : saved.licensed === null ? (canEditEmail ? "unknown" : null) : saved.licensed ? "yes" : "no");
  const form = useRef<HTMLFormElement>(null);
  const errors = result.errors ?? {};
  // They applied before the form asked everyone for experience, so it may stay empty.
  const neverAsked = saved?.yearsExperience === null;

  useEffect(() => {
    if (result.errors) form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [result]);

  const field = (name: Field) => ({
    id: name,
    name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });
  const error = (name: Field) =>
    errors[name] && <FieldError id={`${name}-error`} className="group-has-checked:hidden">{errors[name]}</FieldError>;

  return (
    <form
      ref={form}
      action={action}
      noValidate
      onSubmit={(event) => {
        // Submitting by hand keeps the answers in place when something needs fixing.
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        if (!saved && !canEditEmail) addSource(data);
        startTransition(() => action(data));
      }}
      className="grid gap-5"
    >
      <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="font-medium">{say.name}</label>
          <input {...field("name")} autoComplete="name" required defaultValue={saved?.name} className={input} />
          {error("name")}
        </div>
        <EmailField defaultValue={saved?.email} error={errors.email} result={result} locked={!!saved && !canEditEmail} locale={locale} />
        <PhoneField defaultValue={saved?.phone} error={errors.phone} result={result} locale={locale} />
        <ZipField states={states} saved={saved} zipError={errors.zip} stateError={errors.state} locale={locale} />
      </div>

      <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
        <fieldset data-invalid={errors.languages ? true : undefined} aria-describedby={errors.languages ? "languages-error" : undefined} className="group min-w-0">
          <legend className="font-medium">{canEditEmail ? "Languages" : say.languages}</legend>
          <div className="mt-2 grid grid-cols-2 gap-3">
            {Object.keys(languageNames).filter(isLanguage).map((value) => (
              <label key={value} className={tileClass}>
                <input
                  type="checkbox"
                  name="languages"
                  value={value}
                  defaultChecked={saved?.languages?.split(",").includes(value)}
                  aria-invalid={errors.languages ? true : undefined}
                  className="size-4 accent-white outline-none"
                />
                {say.languageNames[value]}
              </label>
            ))}
          </div>
          {error("languages")}
        </fieldset>
        <fieldset data-invalid={errors.licensed ? true : undefined} aria-describedby={errors.licensed ? "licensed-error" : undefined} className="group min-w-0">
          <legend className="font-medium">{canEditEmail ? "State electrician license" : say.licensed}</legend>
          <div className={`mt-2 grid grid-cols-2 gap-3 ${canEditEmail ? "sm:grid-cols-[1fr_1fr_1.6fr]" : ""}`}>
            {(canEditEmail ? (["yes", "no", "unknown"] as const) : (["yes", "no"] as const)).map((value) => (
              <label key={value} className={`${tileClass} ${value === "unknown" ? "max-sm:col-span-2" : ""}`}>
                <input
                  type="radio"
                  name="licensed"
                  value={value}
                  required
                  defaultChecked={licensed === value}
                  aria-invalid={errors.licensed ? true : undefined}
                  onChange={() => setLicensed(value)}
                  className="size-4 accent-white outline-none"
                />
                {value === "unknown" ? "I don’t know" : say[value]}
              </label>
            ))}
          </div>
          {error("licensed")}
          <p aria-live="polite" className={licensed === "no" && !saved && !canEditEmail ? "mt-2 text-muted" : "sr-only"}>
            {licensed === "no" && !saved && !canEditEmail && say.noLicense}
          </p>
          {licensed === "yes" && (
            <div className="mt-4">
              <label htmlFor="licenseNumber" className="font-medium">{say.licenseNumber} <span className="font-normal text-muted">{say.optional}</span></label>
              <input {...field("licenseNumber")} autoComplete="off" defaultValue={saved?.licenseNumber ?? undefined} className={input} />
              {errors.licenseNumber && <FieldError id="licenseNumber-error">{errors.licenseNumber}</FieldError>}
            </div>
          )}
        </fieldset>
      </div>

      <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
        <div>
          <label htmlFor="years" className="font-medium">{say.years}</label>
          <div className="mt-2 flex items-center gap-4">
            <input
              {...field("years")}
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_YEARS}
              required={neverAsked ? undefined : true}
              defaultValue={saved?.yearsExperience ?? undefined}
              aria-describedby={errors.years ? "years-error years-hint" : "years-hint"}
              className={`${input} mt-0! w-24! shrink-0 tabular-nums`}
            />
            <p id="years-hint" className="leading-snug text-muted">{neverAsked && canEditEmail ? "We never asked. Leave this empty if you don’t know." : say.yearsHint}</p>
          </div>
          {error("years")}
        </div>
        {!saved && (
          <div>
            <label htmlFor="heard" className="font-medium">{canEditEmail ? "How they heard about us" : say.heard} <span className="font-normal text-muted">{say.optional}</span></label>
            <select id="heard" name="heard" defaultValue="" className={input}>
              <option value="">{say.heardNone}</option>
              {Object.entries(say.heardNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
        )}
        {!saved && canEditEmail && (
          <fieldset className="min-w-0">
            <legend className="font-medium">Have you contacted them?</legend>
            <div className="mt-2 grid grid-cols-2 gap-3">
              {(["yes", "no"] as const).map((value) => (
                <label key={value} className={tileClass}>
                  <input type="radio" name="contacted" value={value} defaultChecked={value === "no"} className="size-4 accent-white outline-none" />
                  {say[value]}
                </label>
              ))}
            </div>
          </fieldset>
        )}
      </div>

      <div hidden>
        <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>

      <div className={`border-t border-line pt-5 ${saved || canEditEmail ? "" : "lg:grid lg:grid-cols-[1fr_auto] lg:items-center lg:gap-x-6"}`}>
        {!saved && !canEditEmail && (
          <p className="mb-4 text-sm leading-normal text-muted lg:order-1 lg:mb-0">
            {say.consent[0]} <Link href="/privacy" className="text-black underline underline-offset-4">{say.consent[1]}</Link>{say.consent[2]}
          </p>
        )}
        <p role={result.saved ? "status" : "alert"} className={`mb-4 font-medium empty:hidden lg:col-span-2 ${result.saved ? "" : "bg-black px-4 py-3 text-white"}`}>{pending ? "" : result.message}</p>
        <button
          type="submit"
          disabled={pending}
          className={`${submitClass} lg:order-2`}
        >
          {saved ? (pending ? "Saving…" : "Save Changes") : canEditEmail ? (pending ? "Adding…" : "Add Candidate") : pending ? say.submitting : say.submit}
        </button>
        {onCancel && <button type="button" onClick={onCancel} disabled={pending} className="mt-3 min-h-12 w-full cursor-pointer px-6 underline underline-offset-4 sm:mt-0 sm:w-auto">Cancel</button>}
      </div>
    </form>
  );
}
