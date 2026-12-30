"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { links, nav } from "@/lib/site";
import { Button } from "./Button";

const bar = "wrap flex h-18 items-center justify-between gap-6";
const wordmark = "py-2 text-lg font-semibold tracking-[-0.03em]";
const toggle = "-mr-2 min-h-11 px-2 text-[0.8125rem] font-medium uppercase tracking-[0.04em]";

/** `signIn` is false while email is off, because applicants sign in with an emailed code. */
export function Header({ name, signIn }: { name: string; signIn: boolean }) {
  const overHero = usePathname() === "/";
  const [scrolled, setScrolled] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);
  const close = () => menu.current?.close();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    // The menu button is hidden at desktop widths, so never leave the menu open there.
    const desktop = window.matchMedia("(min-width: 75rem)");
    desktop.addEventListener("change", close);
    return () => {
      window.removeEventListener("scroll", onScroll);
      desktop.removeEventListener("change", close);
    };
  }, []);

  const clear = overHero && !scrolled;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 border-b transition-colors duration-300 ${
        clear ? "border-transparent text-white" : "border-line bg-white text-black"
      }`}
    >
      <div className={bar}>
        <Link href="/" className={wordmark}>{name}</Link>

        <nav aria-label="Main" className="hidden items-center gap-6 nav:flex">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="py-2 text-xs font-medium tracking-[0.03em] uppercase underline-offset-8 hover:underline"
            >
              {item.label}
            </Link>
          ))}
          {signIn && (
            <Link href={links.account} prefetch={false} className="py-2 text-xs font-medium tracking-[0.03em] uppercase underline-offset-8 hover:underline">
              Applicant Sign In
            </Link>
          )}
          <div className="flex gap-2">
            <Button href={links.hire} variant={clear ? "secondaryOnDark" : "secondary"} className="min-h-10! px-4! text-xs!">
              Find Talent
            </Button>
            <Button href={links.apply} variant={clear ? "primaryOnDark" : "primary"} className="min-h-10! px-4! text-xs!">
              Apply Now
            </Button>
          </div>
        </nav>

        <button type="button" aria-haspopup="dialog" onClick={() => menu.current?.showModal()} className={`${toggle} nav:hidden`}>
          Menu
        </button>
      </div>

      <dialog ref={menu} aria-label="Menu" className="m-0 h-dvh w-full overflow-y-auto overscroll-contain bg-white text-black">
        <div className="flex min-h-full flex-col">
          <div className={`${bar} shrink-0`}>
            <Link href="/" onClick={close} className={wordmark}>{name}</Link>
            <button type="button" onClick={close} className={toggle}>Close</button>
          </div>
          <nav aria-label="Mobile" className="wrap flex grow flex-col justify-between gap-10 pt-6 pb-8">
            <ul>
              {nav.map((item) => (
                <li key={item.href} className="border-b border-line">
                  <Link href={item.href} onClick={close} className="block py-4 text-2xl font-medium tracking-[-0.03em] uppercase">
                    {item.label}
                  </Link>
                </li>
              ))}
              {signIn && (
                <li className="border-b border-line">
                  <Link href={links.account} prefetch={false} onClick={close} className="block py-4 text-2xl font-medium tracking-[-0.03em] uppercase">
                    Applicant Sign In
                  </Link>
                </li>
              )}
            </ul>
            <div className="grid gap-3" onClick={close}>
              <Button href={links.apply}>Apply Now</Button>
              <Button href={links.hire} variant="secondary">Find Talent</Button>
            </div>
          </nav>
        </div>
      </dialog>
    </header>
  );
}
