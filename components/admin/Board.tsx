"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { changeStatus } from "@/app/admin/actions";
import type { ListedApplicant } from "@/lib/applicants";
import { availabilityNames, statuses, summarize, type Status } from "@/lib/application";
import { formatMiles } from "@/lib/format";
import { StatusSelect } from "./StatusSelect";

export type Card = ListedApplicant & { since: string; matched: string[] };
type Props = { columns: { status: Status; total: number; href: string; cards: Card[] }[]; query: string };

/** A column for each status. Dragging needs a mouse, so every card has the status menu too. */
export function Board({ columns, query }: Props) {
  const [moves, addMove] = useOptimistic({} as Record<number, Status>, (all, [id, to]: [number, Status]) => ({ ...all, [id]: to }));
  const [over, setOver] = useState<Status | null>(null);
  const [failed, setFailed] = useState(false);
  const [, startTransition] = useTransition();
  const cards = columns.flatMap((c) => c.cards);

  function move(id: number, to: Status) {
    const card = cards.find((c) => c.id === id);
    if (!card || (moves[id] ?? card.status) === to) return;
    startTransition(async () => {
      addMove([id, to]);
      setFailed(false);
      try {
        await changeStatus([id], to);
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <div className="flex h-full flex-col">
      <p role="alert" className="text-[0.8125rem] font-medium not-empty:pb-3">{failed && "That move didn’t save. Try again."}</p>
      <div className="flex min-h-0 grow snap-x gap-3 overflow-x-auto pb-4 text-[0.8125rem]" tabIndex={0} role="group" aria-label="Pipeline">
        {columns.map(({ status, total, href, cards: own }) => {
          const here = cards.filter((c) => (moves[c.id] ?? c.status) === status);
          const count = total + here.length - own.length;
          return (
            <section
              key={status}
              aria-label={statuses[status]}
              onDragOver={(event) => {
                if (!event.dataTransfer.types.includes("application/x-candidate")) return;
                event.preventDefault();
                setOver(status);
              }}
              onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(null); }}
              onDrop={(event) => {
                event.preventDefault();
                setOver(null);
                move(Number(event.dataTransfer.getData("application/x-candidate")), status);
              }}
              className={`flex w-64 shrink-0 snap-start flex-col border bg-paper lg:w-auto lg:min-w-52 lg:flex-1 ${over === status ? "border-black" : "border-line"}`}
            >
              <h2 className="flex shrink-0 justify-between px-3 py-2.5 font-semibold">{statuses[status]} <span className="font-normal text-muted tabular-nums">{count.toLocaleString("en-US")}</span></h2>
              <ul className="relative grid min-h-24 grow content-start gap-2 overflow-y-auto overscroll-contain px-2 pb-2">
                {here.map((c) => (
                  <li
                    key={c.id}
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.setData("application/x-candidate", String(c.id));
                      event.dataTransfer.effectAllowed = "move";
                    }}
                    onDragEnd={() => setOver(null)}
                    className="min-w-0 cursor-grab border border-line bg-white p-3 hover:border-black active:cursor-grabbing"
                  >
                    <Link draggable={false} href={`/admin/applicants/${c.id}?${new URLSearchParams({ back: query })}`} prefetch={false} className="font-medium wrap-anywhere underline-offset-4 hover:underline">{c.name}</Link>
                    <p className="text-muted">{c.city && `${c.city}, `}{c.state}{c.miles !== null && `, ${formatMiles(c.miles)} away`}</p>
                    <p className="text-muted">{summarize(c).replace(/^./, (l) => l.toUpperCase())}</p>
                    {c.availability && <p className="font-medium">{availabilityNames[c.availability]}</p>}
                    <Words words={c.keywords} matched={c.matched} />
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <StatusSelect id={c.id} name={c.name} status={moves[c.id] ?? c.status} />
                      <span className="shrink-0 text-right text-xs whitespace-nowrap text-muted">{c.since}</span>
                    </div>
                  </li>
                ))}
                {!here.length && <li className="px-1 py-2 text-muted">No one here</li>}
                {total > own.length && <li className="px-1 py-2"><Link href={href} prefetch={false} className="underline underline-offset-4">See all {total.toLocaleString("en-US")} in the list</Link></li>}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

const SHOWN = 4;
/** A few keywords, with the ones being looked for first and in bold. */
export function Words({ words, matched }: { words: string[]; matched: string[] }) {
  if (!words.length) return null;
  const rest = words.filter((w) => !matched.includes(w));
  const shown = [...matched, ...rest.slice(0, Math.max(0, SHOWN - matched.length))];
  return (
    <p className="mt-1.5 flex flex-wrap gap-1 text-xs">
      {shown.map((w) => <span key={w} className={`border px-1.5 py-0.5 ${matched.includes(w) ? "border-black font-medium" : "border-line bg-white text-muted"}`}>{w}</span>)}
      {words.length > shown.length && <span className="py-0.5 text-muted">+{words.length - shown.length}</span>}
    </p>
  );
}
