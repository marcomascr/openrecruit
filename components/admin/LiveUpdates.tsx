"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Updates } from "@/lib/applicants";

// How often to check without a live connection, and as a backup with one.
const VISIBLE_MS = 5_000;
const HIDDEN_MS = 20_000;
const CONNECTED_MS = 60_000;
const PING_MS = 30_000;
const MAX_RETRY_MS = 60_000;
const NOTICE_MS = 15_000;

function setTitleCount(count: number) {
  const title = (count ? `(${count}) ` : "") + document.title.replace(/^\(\d+\) /, "");
  if (title !== document.title) document.title = title;
}

/** Keeps admin pages current, and announces new applications on every admin page. */
export function LiveUpdates({ latest, version }: Pick<Updates, "latest" | "version">) {
  const router = useRouter();
  const [state, setState] = useState<"live" | "offline" | "signed-out">("live");
  const [arrivals, setArrivals] = useState<Updates["arrivals"]>([]);
  const seen = useRef({ latest, version });

  // The server announces changes over a WebSocket. Regular checks fill in whenever that is down.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    let busy = false;
    let again = false;
    let socket: WebSocket | undefined;
    let retry: ReturnType<typeof setTimeout>;
    let failures = 0;
    let missed = 0;

    const connected = () => socket?.readyState === WebSocket.OPEN;

    /** `changed` means the server said so, which covers deletions that leave the version alone. */
    async function check(changed = false) {
      if (stopped) return;
      if (busy) {
        again ||= changed;
        return;
      }
      busy = true;
      clearTimeout(timer);
      try {
        const response = await fetch(`/admin/updates?after=${seen.current.latest}`, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
        if (stopped) return;
        if (response.status === 401) {
          stopped = true;
          socket?.close();
          return setState("signed-out");
        }
        if (!response.ok) throw new Error(`Status ${response.status}`);
        const updates: Updates = await response.json();
        if (stopped) return;
        setState("live");
        if (changed || updates.version !== seen.current.version) {
          seen.current = updates;
          // Forms on these pages keep what has been typed when their page refreshes.
          router.refresh();
        }
        if (updates.arrivals.length) {
          setArrivals((before) => [...updates.arrivals, ...before]);
          if (document.hidden) setTitleCount((missed += updates.arrivals.length));
        }
      } catch {
        if (!stopped) setState("offline");
      } finally {
        busy = false;
        if (!stopped) {
          if (again) {
            again = false;
            check(true);
          } else timer = setTimeout(() => check(), connected() ? CONNECTED_MS : document.hidden ? HIDDEN_MS : VISIBLE_MS);
        }
      }
    }

    // Refreshing the list writes the page title again, so put the count back.
    const titles = new MutationObserver(() => missed && setTitleCount(missed));
    titles.observe(document.head, { childList: true, subtree: true, characterData: true });

    function connect() {
      const ws = (socket = new WebSocket(`${location.origin.replace(/^http/, "ws")}/admin/live`));
      let ping: ReturnType<typeof setInterval>;
      let answered = true;
      ws.onopen = () => {
        failures = 0;
        check(); // Catches anything from before the connection opened.
        ping = setInterval(() => {
          if (!answered) return ws.close();
          answered = false;
          ws.send("ping");
        }, PING_MS);
      };
      ws.onmessage = (event) => {
        answered = true;
        if (event.data === "changed") check(true);
      };
      ws.onclose = () => {
        clearInterval(ping);
        if (stopped) return;
        check();
        // A little randomness keeps every page from reconnecting at the same moment.
        retry = setTimeout(connect, Math.min(MAX_RETRY_MS, 1000 * 2 ** failures++) * (0.75 + Math.random() / 2));
      };
    }

    function onVisibility() {
      if (document.hidden) return;
      missed = 0;
      setTitleCount(0);
      check();
    }

    timer = setTimeout(() => check(), VISIBLE_MS);
    if (process.env.NODE_ENV === "production") connect(); // `next dev` has no Durable Objects.
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stopped = true;
      titles.disconnect();
      socket?.close();
      clearTimeout(retry);
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [router]);

  // Closes by itself, but only once the tab has been in view long enough to read it.
  useEffect(() => {
    if (!arrivals.length) return;
    let timer: ReturnType<typeof setTimeout>;
    const restart = () => {
      clearTimeout(timer);
      if (!document.hidden) timer = setTimeout(() => setArrivals([]), NOTICE_MS);
    };
    restart();
    document.addEventListener("visibilitychange", restart);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", restart);
    };
  }, [arrivals]);

  return (
    <>
      <span role="status" className="text-muted">
        {state === "live" && <span title="Live: new applications appear by themselves" className="block size-2 rounded-full bg-black"><span className="sr-only">Live</span></span>}
        {state === "offline" && "Reconnecting…"}
        {state === "signed-out" && (
          <>Signed out. <a href="/admin/login" className="text-black underline underline-offset-4">Sign in</a></>
        )}
      </span>
      <div aria-live="polite" className="fixed top-16 right-4 z-20 w-[min(22rem,calc(100%-2rem))] text-black">
        {arrivals.length > 0 && (
          <div className="border border-black bg-white p-4 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <p className="font-semibold">{arrivals.length === 1 ? "New application" : `${arrivals.length} new applications`}</p>
              <button type="button" onClick={() => setArrivals([])} className="-m-2 cursor-pointer p-2 underline underline-offset-4">Dismiss</button>
            </div>
            <ul className="mt-2 grid gap-2">
              {arrivals.slice(0, 3).map((a) => (
                <li key={a.id}>
                  <Link href={`/admin/applicants/${a.id}`} prefetch={false} onClick={() => setArrivals([])} className="font-medium break-words underline underline-offset-4">{a.name}</Link>
                  <span className="block text-muted">{a.place}, {a.detail}</span>
                </li>
              ))}
            </ul>
            {arrivals.length > 3 && <p className="mt-2 text-muted">And {arrivals.length - 3} more in the list.</p>}
          </div>
        )}
      </div>
    </>
  );
}
