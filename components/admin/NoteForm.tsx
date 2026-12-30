"use client";

import { useRef, useState, useTransition } from "react";

export function NoteForm({ action }: { action: (form: FormData) => Promise<void> }) {
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={form}
      action={action}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(async () => {
          setFailed(false);
          try {
            await action(data);
            form.current?.reset();
          } catch {
            setFailed(true);
          }
        });
      }}
    >
      <label htmlFor="note" className="text-sm font-medium">Add a note</label>
      <textarea id="note" name="note" required maxLength={4000} rows={3} className="mt-1.5 block w-full rounded-none border border-[#767676] bg-white p-3 text-base sm:text-sm" />
      {failed && <p role="alert" className="mt-2 text-sm font-medium">The note wasn’t saved. Try again.</p>}
      <button type="submit" disabled={pending} className="mt-2 min-h-11 cursor-pointer border border-black px-4 text-sm font-medium transition-colors hover:bg-black hover:text-white disabled:opacity-60">
        {pending ? "Saving…" : "Save note"}
      </button>
    </form>
  );
}
