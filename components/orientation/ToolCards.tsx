"use client";

import { useState } from "react";
import type { Tool, ToolName } from "@/content/orientation/types";
import { ui } from "@/content/orientation/ui";
import type { Locale } from "@/lib/text";
import { Picture } from "./pictures";

type Props = { names: ToolName[]; tools: Partial<Record<ToolName, Tool>>; locale: Locale };

export function ToolCards({ names, tools, locale }: Props) {
  return (
    <ul className="mt-5 grid gap-3 sm:grid-cols-2">
      {names.map((name) => tools[name] && <li key={name}><Card name={name} tool={tools[name]} locale={locale} /></li>)}
    </ul>
  );
}

function Card({ name, tool, locale }: { name: ToolName; tool: Tool; locale: Locale }) {
  const say = ui[locale];
  const [flipped, setFlipped] = useState(false);
  return (
    <button type="button" aria-expanded={flipped} onClick={() => setFlipped(!flipped)} className="block min-h-40 w-full cursor-pointer border border-black p-4 text-left hover:bg-paper sm:h-full">
      {/* The key makes each side a new element, so the turn plays every time. */}
      <span key={String(flipped)} aria-live="polite" className="orientation-flip block">
        {flipped ? (
          <>
            <span className="block text-lg font-semibold tracking-[-0.02em]">{tool.name}</span>
            <span className="mt-2 block leading-snug"><span className="font-semibold">{say.usedFor}: </span>{tool.use}</span>
            <span className="mt-2 block leading-snug"><span className="font-semibold">{say.mistake}: </span>{tool.mistake}</span>
            <span className="mt-2.5 block text-sm underline underline-offset-4">{say.flipBack}</span>
          </>
        ) : (
          <span className="flex items-center gap-4 sm:block">
            <span className="block w-32 shrink-0 bg-white sm:w-full"><Picture name={name} alt={tool.looks} /></span>
            <span className="block min-w-0 sm:mt-3">
              <span className="block text-lg leading-tight font-semibold tracking-[-0.02em]">{tool.name}</span>
              <span className="mt-1.5 block text-sm underline underline-offset-4">{say.flip}</span>
            </span>
          </span>
        )}
      </span>
    </button>
  );
}
