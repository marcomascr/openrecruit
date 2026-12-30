"use client";

import { useState, useTransition } from "react";
import type { CallResult } from "@/app/admin/call-actions";

type Props = { action: () => Promise<CallResult | void>; label: string; busy: string; confirm?: string; primary?: boolean };

/** A button that runs one action and says how it went. */
export function ActionButton({ action, label, busy, confirm: question, primary = false }: Props) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<CallResult | null>(null);
  return (
    <div>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (question && !window.confirm(question)) return;
          setResult(null);
          startTransition(async () => {
            const outcome = await action().catch(() => ({ ok: false, message: "That didn’t work. Try again." }));
            setResult(outcome ?? null);
          });
        }}
        className={`min-h-11 cursor-pointer border border-black px-5 text-sm font-medium transition-colors disabled:cursor-wait disabled:opacity-60 ${primary ? "bg-black text-white hover:bg-white hover:text-black" : "hover:bg-black hover:text-white"}`}
      >
        {pending ? busy : label}
      </button>
      <p role="status" className={`mt-2 max-w-md text-sm empty:hidden ${result?.ok ? "text-muted" : "font-semibold"}`}>{result?.message}</p>
    </div>
  );
}
