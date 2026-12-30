"use client";

import { startRegistration, WebAuthnError } from "@simplewebauthn/browser";
import { useRef, useState, useTransition } from "react";
import { beginPasskey, deletePasskey, savePasskey } from "@/app/admin/passkey-actions";
import { formatDay } from "@/lib/format";
import type { Passkey } from "@/lib/passkeys";

const outline = "min-h-11 cursor-pointer border border-black px-5 text-sm font-medium transition-colors hover:bg-black hover:text-white disabled:opacity-60";

const thisDevice = () => ["iPhone", "iPad", "Android", "Windows", "Mac"].find((name) => navigator.userAgent.includes(name)) ?? "Passkey";

export function PasskeySettings({ email, passkeys }: { email: string; passkeys: Passkey[] }) {
  return (
    <>
      <h3 className="font-semibold">Passkeys</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Sign in with your face, fingerprint, or device PIN instead of an emailed code. These are for <span className="wrap-anywhere text-black">{email}</span>. Other ways to sign in keep working.
      </p>
      <AddPasskey />
      <h4 className="mt-8 text-sm font-medium">Your passkeys</h4>
      {passkeys.length ? (
        <ul className="mt-1 divide-y divide-line">
          {passkeys.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-6 py-3">
              <div className="min-w-0">
                <p className="font-medium wrap-anywhere">{p.name}</p>
                <p className="text-sm text-muted">Added {formatDay(p.created_at)}. {p.last_used_at ? `Last used ${formatDay(p.last_used_at)}.` : "Not used yet."}</p>
              </div>
              <RemovePasskey id={p.id} name={p.name} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted">None yet</p>
      )}
    </>
  );
}

function AddPasskey() {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const form = useRef<HTMLFormElement>(null);

  async function add(name: string) {
    const options = await beginPasskey();
    if (!options) return { ok: false, message: "You have 10 passkeys, which is the most you can add. Remove one first." };
    const saved = await savePasskey(name || thisDevice(), await startRegistration({ optionsJSON: options }));
    if (saved) form.current?.reset();
    return saved ? { ok: true, message: "Passkey added. You can use it next time you sign in." } : { ok: false, message: "The passkey wasn’t added. Try again." };
  }

  return (
    <form
      ref={form}
      onSubmit={(event) => {
        event.preventDefault();
        const name = String(new FormData(event.currentTarget).get("name")).trim();
        setResult(null);
        startTransition(async () => {
          setResult(
            await add(name).catch((error) => {
              const known = error instanceof WebAuthnError && error.code === "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED";
              return { ok: false, message: known ? "This device already has a passkey for you." : "No passkey was added. Try again, or use another browser if yours doesn’t support passkeys." };
            }),
          );
        });
      }}
      className="mt-6"
    >
      <label htmlFor="passkey-name" className="text-sm font-medium">Name <span className="font-normal text-muted">(optional)</span></label>
      <div className="mt-1.5 flex flex-wrap gap-3">
        <input id="passkey-name" name="name" maxLength={60} autoComplete="off" placeholder="Work laptop" className="min-h-11 min-w-0 grow rounded-none border border-[#767676] bg-white px-3 text-base placeholder:text-muted sm:text-sm" />
        <button type="submit" disabled={pending} className="min-h-11 cursor-pointer border border-black bg-black px-5 text-sm font-medium text-white transition-colors hover:bg-white hover:text-black disabled:opacity-60">{pending ? "Waiting for your device…" : "Add a passkey"}</button>
      </div>
      <p role="status" className={`mt-2 text-sm empty:hidden ${result?.ok ? "text-muted" : "font-semibold"}`}>{result?.message}</p>
    </form>
  );
}

function RemovePasskey({ id, name }: { id: string; name: string }) {
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  return (
    <div className="shrink-0 text-right">
      <button
        type="button"
        disabled={pending}
        aria-label={`Remove ${name}`}
        onClick={() => {
          if (!window.confirm(`Remove “${name}”? It will stop working for sign-in right away.`)) return;
          startTransition(async () => {
            setFailed(false);
            await deletePasskey(id).catch(() => setFailed(true));
          });
        }}
        className={outline}
      >
        {pending ? "Removing…" : "Remove"}
      </button>
      {failed && <p role="alert" className="mt-1 text-sm font-medium">Not removed. Try again.</p>}
    </div>
  );
}
