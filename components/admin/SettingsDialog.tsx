"use client";

import { useState, type Ref } from "react";
import type { Passkey } from "@/lib/passkeys";
import { PasskeySettings } from "./Passkeys";

type Props = { ref: Ref<HTMLDialogElement>; open: boolean; onClose: () => void; email: string; passkeys: Passkey[] };

/** To add a section, give it a name here and its content in `content` below. */
const sections = { passkeys: "Passkeys" } as const;
type Section = keyof typeof sections;

export function SettingsDialog({ ref, open, onClose, email, passkeys }: Props) {
  const [section, setSection] = useState<Section>("passkeys");
  const content: Record<Section, React.ReactNode> = {
    passkeys: <PasskeySettings email={email} passkeys={passkeys} />,
  };
  return (
    <dialog
      ref={ref}
      aria-labelledby="settings-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close(); // The area around the window
      }}
      className="m-auto h-[min(38rem,calc(100dvh-2rem))] w-[min(52rem,calc(100%-2rem))] bg-white p-0 text-base text-black backdrop:bg-black/60"
    >
      <div className="flex h-full flex-col">
        <div className="flex min-h-14 shrink-0 items-center justify-between border-b border-line px-5">
          <h2 id="settings-title" className="text-lg font-semibold tracking-[-0.02em]">Settings</h2>
          <form method="dialog"><button type="submit" className="min-h-11 cursor-pointer text-sm underline underline-offset-4">Close</button></form>
        </div>
        <div className="flex min-h-0 grow flex-col sm:flex-row">
          <nav aria-label="Settings" className="flex shrink-0 gap-1 overflow-x-auto border-b border-line bg-paper p-2 text-sm sm:w-44 sm:flex-col sm:border-r sm:border-b-0 sm:p-3">
            {(Object.keys(sections) as Section[]).map((key) => (
              <button key={key} type="button" aria-current={section === key ? "true" : undefined} onClick={() => setSection(key)} className="min-h-10 cursor-pointer px-3 text-left whitespace-nowrap hover:bg-line aria-[current]:bg-line aria-[current]:font-medium">
                {sections[key]}
              </button>
            ))}
          </nav>
          {/* Only there while open, so old messages and half-typed text are gone the next time. */}
          <section aria-label={sections[section]} className="min-h-0 min-w-0 grow overflow-y-auto overscroll-contain p-5 sm:p-6">{open && content[section]}</section>
        </div>
      </div>
    </dialog>
  );
}
