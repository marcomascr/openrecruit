"use client";

import { useRef, useState } from "react";
import type { Tool, ToolName } from "@/content/orientation/types";
import { ui } from "@/content/orientation/ui";
import type { Locale } from "@/lib/text";
import { Picture } from "./pictures";

type Props = { names: ToolName[]; tools: Partial<Record<ToolName, Tool>>; locale: Locale };

/** Three names per picture. The order looks mixed but is the same every time, so the page never changes while loading. */
function options(names: ToolName[], at: number) {
  const three = [names[at], names[(at + 1) % names.length], names[(at + 3) % names.length]];
  return [...three.slice(at % 3), ...three.slice(0, at % 3)];
}

export function ToolMatch({ names, tools, locale }: Props) {
  const say = ui[locale];
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<ToolName | null>(null);
  const top = useRef<HTMLParagraphElement>(null);
  const name = names[at];
  const right = picked === name;
  const last = at === names.length - 1;

  function show(next: number) {
    setAt(next);
    setPicked(null);
    top.current?.focus();
  }

  return (
    <div className="mt-5">
      <p ref={top} tabIndex={-1} className="text-sm text-muted outline-none">{say.whichTool(at + 1, names.length)}</p>
      <div className="mt-2 border border-black p-3"><Picture key={name} name={name} alt={tools[name]?.looks ?? ""} className="mx-auto max-w-72" /></div>
      <div className="mt-3 grid gap-2.5">
        {options(names, at).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={picked === option}
            onClick={() => setPicked(option)}
            className="min-h-12 cursor-pointer border border-[#767676] px-4 py-2.5 text-left text-[1.0625rem] font-medium hover:border-black hover:bg-paper aria-pressed:border-black aria-pressed:bg-black aria-pressed:text-white"
          >
            {tools[option]?.name}
          </button>
        ))}
      </div>
      <div aria-live="polite" className="mt-3 min-h-7">
        {picked && <p className="text-[1.0625rem] font-semibold">{(right ? say.matched : say.notThat)(tools[picked]?.name ?? "")}{right && last && ` ${say.allMatched}`}</p>}
      </div>
      {right && (
        <button type="button" onClick={() => show(last ? 0 : at + 1)} className="mt-2 min-h-12 w-full cursor-pointer border border-black px-6 text-[0.8125rem] font-medium tracking-[0.04em] uppercase transition-colors duration-200 hover:bg-black hover:text-white sm:w-auto">
          {last ? say.playAgain : say.nextTool}
        </button>
      )}
    </div>
  );
}
