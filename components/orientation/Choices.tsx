"use client";

import { useState } from "react";
import type { Choice } from "@/content/orientation/types";
import { ui } from "@/content/orientation/ui";
import type { Locale } from "@/lib/text";

/** Answers with an explanation for each. Nothing is scored, and people can look at every answer. */
export function Choices({ choices, locale }: { choices: Choice[]; locale: Locale }) {
  const say = ui[locale];
  const [picked, setPicked] = useState<number | null>(null);
  const answer = picked === null ? null : choices[picked];
  return (
    <>
      <div className="mt-5 grid gap-2.5">
        {choices.map((choice, i) => (
          <button
            key={choice.text}
            type="button"
            aria-pressed={picked === i}
            onClick={() => setPicked(i)}
            className="min-h-12 cursor-pointer border border-[#767676] px-4 py-3 text-left text-[1.0625rem] leading-snug hover:border-black hover:bg-paper aria-pressed:border-black aria-pressed:bg-black aria-pressed:text-white"
          >
            {choice.text}
          </button>
        ))}
      </div>
      <div aria-live="polite" className="mt-4">
        {answer && (
          <div className="border-2 border-black px-4 py-3.5">
            <p className="flex items-center gap-2.5 font-semibold">
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.5} className="size-5 shrink-0">
                <path d={answer.best ? "m3 10.5 5 5 9-11" : "m4 4 12 12M16 4 4 16"} />
              </svg>
              {answer.best ? say.goodChoice : say.notBest}
            </p>
            <p className="mt-1 text-[1.0625rem] leading-relaxed">{answer.why}</p>
            {!answer.best && <p className="mt-1.5 text-sm text-muted">{say.tryAnother}</p>}
          </div>
        )}
      </div>
    </>
  );
}
