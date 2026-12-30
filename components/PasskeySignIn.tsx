"use client";

import { browserSupportsWebAuthn, startAuthentication } from "@simplewebauthn/browser";
import { useState, useSyncExternalStore, useTransition } from "react";
import { beginPasskeySignIn, completePasskeySignIn } from "@/app/admin/login/actions";

const never = () => () => {};

export function PasskeySignIn() {
  const supported = useSyncExternalStore(never, browserSupportsWebAuthn, () => false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  if (!supported) return null;

  async function signIn() {
    const start = await beginPasskeySignIn();
    if ("error" in start) return setError(start.error ?? "");
    let answer;
    try {
      answer = await startAuthentication({ optionsJSON: start.options });
    } catch {
      return setError("No passkey was used. Try again, or get a code by email.");
    }
    // Goes to the dashboard when it works.
    const result = await completePasskeySignIn(answer);
    if (result) setError(result.error);
  }

  return (
    <div className="mt-8 max-w-md border-t border-line pt-6">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setError("");
          startTransition(signIn);
        }}
        className="min-h-12 w-full cursor-pointer border border-black px-6 font-medium transition-colors hover:bg-black hover:text-white disabled:opacity-60 sm:w-auto"
      >
        {pending ? "Checking…" : "Sign in with a passkey"}
      </button>
      {error && <p role="alert" className="mt-2 text-sm font-medium">{error}</p>}
    </div>
  );
}
