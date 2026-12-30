"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { adminSignOut } from "@/app/admin/actions";
import type { Passkey } from "@/lib/passkeys";
import { SettingsDialog } from "./SettingsDialog";

const item = "flex min-h-10 w-full cursor-pointer items-center gap-3 px-4 text-left hover:bg-paper";

function Icon({ path }: { path: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0"><path d={path} /></svg>;
}

/** Who is signed in, with everything that belongs to their account behind it. */
export function AccountMenu({ email, passkeys }: { email: string; passkeys: Passkey[] }) {
  const menu = useRef<HTMLDivElement>(null);
  const settings = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" popoverTarget="account-menu" className="flex min-h-11 min-w-0 cursor-pointer items-center gap-2 lg:min-h-10 lg:grow lg:pr-1 lg:pl-3 lg:hover:bg-line">
        <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center bg-black text-xs font-semibold text-white">{email[0].toUpperCase()}</span>
        <span className="sr-only">Account menu, </span>
        <span className="truncate max-lg:sr-only">{email}</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="hidden size-4 shrink-0 lg:block"><path d="m6 15 6-6 6 6" /></svg>
      </button>

      {/* The browser closes it on Escape or a click elsewhere. It opens above the button on computers and below it on phones. */}
      <div ref={menu} id="account-menu" popover="auto" className="fixed inset-auto top-15 right-4 m-0 w-[min(15rem,calc(100%-2rem))] border border-black bg-white py-1.5 text-[0.8125rem] text-black shadow-lg lg:top-auto lg:right-auto lg:bottom-15 lg:left-2">
        <p className="truncate px-4 py-2 text-muted">{email}</p>
        <button
          type="button"
          onClick={() => {
            // Closed first, so leaving the window puts the keyboard back on the account button.
            menu.current?.hidePopover();
            setOpen(true);
            settings.current?.showModal();
          }}
          className={item}
        >
          <Icon path="M4 7h9m5 0h2M4 17h2m5 0h9M15.5 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm-7 10a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />
          Passkeys
        </button>
        <Link href="/admin/settings" onClick={() => menu.current?.hidePopover()} className={item}>
          <Icon path="M4 20V8l8-4 8 4v12M9 20v-6h6v6M3 20h18" />
          Business settings
        </Link>
        <form action={adminSignOut} className="mt-1.5 border-t border-line pt-1.5">
          <button type="submit" className={item}>
            <Icon path="M10 4H5v16h5M14 8l4 4-4 4M18 12H9" />
            Sign out
          </button>
        </form>
      </div>

      <SettingsDialog ref={settings} open={open} onClose={() => setOpen(false)} email={email} passkeys={passkeys} />
    </>
  );
}
