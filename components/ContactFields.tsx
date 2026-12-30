"use client";

import { useEffect, useRef, useState } from "react";
import { emailProblem, formatPhone, phoneProblem, suggestEmail } from "@/lib/contact";
import { text, type Locale } from "@/lib/text";
import { FieldError } from "./FieldError";
import { inputClass } from "./formStyles";

/**
 * Checks a field while someone types. A correct answer is confirmed at once, but a
 * problem only shows after a pause or on leaving the field, so nobody is corrected mid-word.
 * `result` changes with each reply from the server, whose own error then shows until the next edit.
 */
function useLiveCheck(problemWith: (value: string) => string | null, serverError: string | undefined, result: unknown) {
  const [live, setLive] = useState<{ result: unknown; valid: boolean; problem: string | null } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const current = live?.result === result ? live : null;
  return {
    valid: !!current?.valid,
    problem: current ? current.problem : (serverError ?? null),
    typed(value: string) {
      clearTimeout(timer.current);
      const problem = problemWith(value);
      // Keep a message that's already showing up to date, but don't start with one.
      setLive({ result, valid: !problem, problem: problem && current?.problem ? problem : null });
      if (problem && value.trim()) timer.current = setTimeout(() => setLive({ result, valid: false, problem }), 1500);
    },
    left(value: string) {
      clearTimeout(timer.current);
      // Passing through an empty field isn't a mistake.
      if (!value.trim()) return;
      const problem = problemWith(value);
      if (problem || current) setLive({ result, valid: !problem, problem });
    },
  };
}

type Props = { defaultValue?: string; error?: string; result: unknown; locale: Locale };

const box = `${inputClass} mt-0! pr-10!`;

function Shell({ id, label, valid, problem, children, after }: { id: string; label: string; valid: boolean; problem: string | null; children: React.ReactNode; after?: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="font-medium">{label}</label>
      <div className="relative mt-2">
        {children}
        {valid && (
          <svg aria-hidden="true" viewBox="0 0 16 16" className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2">
            <path d="m2 8.5 4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
        )}
      </div>
      <div aria-live="polite">
        {problem && <FieldError id={`${id}-error`}>{problem}</FieldError>}
        {after}
      </div>
    </div>
  );
}

export function EmailField({ defaultValue, error, result, locked = false, locale }: Props & { locked?: boolean }) {
  const check = useLiveCheck((value) => emailProblem(value, locale), error, result);
  const say = text[locale].form;
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  return (
    <Shell
      id="email"
      label={say.email}
      valid={check.valid && !suggestion}
      problem={check.problem}
      after={
        <>
          {suggestion && !check.problem && (
            <p className="mt-2 text-sm">
              {say.didYouMean}{" "}
              <button
                type="button"
                onClick={() => {
                  if (!input.current) return;
                  input.current.value = suggestion;
                  setSuggestion(null);
                  check.typed(suggestion);
                  input.current.focus();
                }}
                className="cursor-pointer font-medium break-all underline underline-offset-4"
              >
                {suggestion}
              </button>
              ?
            </p>
          )}
          {locked && <p className="mt-2 text-sm text-muted">{say.emailLocked}</p>}
        </>
      }
    >
      <input
        ref={input}
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        required
        defaultValue={defaultValue}
        readOnly={locked}
        onChange={(event) => {
          check.typed(event.target.value);
          setSuggestion(suggestEmail(event.target.value));
        }}
        onBlur={(event) => !locked && check.left(event.target.value)}
        aria-invalid={check.problem ? true : undefined}
        aria-describedby={check.problem ? "email-error" : undefined}
        className={`${box} read-only:bg-paper`}
      />
    </Shell>
  );
}

export function PhoneField({ defaultValue, error, result, locale }: Props) {
  const check = useLiveCheck((value) => phoneProblem(value, locale), error, result);
  return (
    <Shell id="phone" label={text[locale].form.phone} valid={check.valid} problem={check.problem}>
      <input
        id="phone"
        name="phone"
        type="tel"
        autoComplete="tel"
        placeholder="(555) 123-4567"
        required
        defaultValue={defaultValue && formatPhone(defaultValue)}
        onChange={(event) => {
          const input = event.target;
          const caret = input.selectionStart ?? input.value.length;
          const atEnd = caret === input.value.length;
          const formatted = formatPhone(input.value);
          if (formatted !== input.value) {
            // Keep the cursor after the same digit it was after before formatting.
            let before = input.value.slice(0, caret).replace(/\D/g, "").length;
            if (/^\s*\+?1/.test(input.value) && before > 0) before--;
            input.value = formatted;
            let position = 0;
            for (let seen = 0; position < formatted.length && seen < before; position++) if (/\d/.test(formatted[position])) seen++;
            if (atEnd) position = formatted.length;
            input.setSelectionRange(position, position);
          }
          check.typed(formatted);
        }}
        onBlur={(event) => check.left(event.target.value)}
        aria-invalid={check.problem ? true : undefined}
        aria-describedby={check.problem ? "phone-error" : undefined}
        className={`${box} placeholder:text-[#767676] tabular-nums`}
      />
    </Shell>
  );
}
