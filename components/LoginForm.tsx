"use client";

import { useActionState, useEffect, useRef } from "react";
import type { LoginState } from "@/lib/sign-in";
import { inputClass, submitClass } from "./formStyles";

type Props = {
  action: (previous: LoginState, form: FormData) => Promise<LoginState>;
  emailLabel: string;
  /** Finishes "If ___, a 6-digit code is on its way", around the address. */
  condition: [before: string, after?: string];
  loginPath: string;
};

export function LoginForm({ action: signIn, emailLabel, condition, loginPath }: Props) {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, { step: "email" });
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.step === "code" || state.error) input.current?.focus();
  }, [state]);

  const described = { "aria-invalid": state.error ? true : undefined, "aria-describedby": state.error ? "login-error" : undefined };
  const error = state.error && <p id="login-error" role="alert" className="mt-2 text-sm font-medium">{state.error}</p>;

  if (state.step === "email") {
    return (
      <form key="email" action={action} noValidate className="max-w-md">
        <input type="hidden" name="intent" value="request" />
        <label htmlFor="email" className="font-medium">{emailLabel}</label>
        <input ref={input} id="email" name="email" type="email" autoComplete="email" required defaultValue={state.email} {...described} className={inputClass} />
        {error}
        <button type="submit" disabled={pending} className={`mt-6 ${submitClass}`}>{pending ? "Sending…" : "Email Me a Code"}</button>
      </form>
    );
  }

  return (
    <div className="max-w-md">
      <p role="status" className="leading-relaxed text-muted">
        If {condition[0]} <span className="font-medium break-words text-black">{state.email}</span>{condition[1]}, a 6-digit code is on its way. It works for 10 minutes.
      </p>
      <form key="code" action={action} noValidate className="mt-8">
        <input type="hidden" name="intent" value="verify" />
        <label htmlFor="code" className="font-medium">6-digit code</label>
        <input ref={input} id="code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={11} required {...described} className={`${inputClass} text-xl! tracking-[0.2em] tabular-nums`} />
        {error}
        <button type="submit" disabled={pending} className={`mt-6 ${submitClass}`}>{pending ? "Checking…" : "Sign In"}</button>
      </form>
      <form action={action} className="mt-6">
        <input type="hidden" name="intent" value="request" />
        <input type="hidden" name="email" value={state.email} />
        <button type="submit" disabled={pending} className="min-h-11 cursor-pointer underline underline-offset-4">Send a new code</button>
      </form>
      {/* A full page load, so the form starts over. */}
      <a href={loginPath} className="inline-block py-2.5 underline underline-offset-4">Use a different email</a>
    </div>
  );
}
