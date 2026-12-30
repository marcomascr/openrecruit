"use client";

import { useEffect, useRef, useState } from "react";
import type { Application, Place } from "@/lib/application";
import { licensing } from "@/lib/licensing";
import { text, type Locale } from "@/lib/text";
import { FieldError } from "./FieldError";
import { inputClass } from "./formStyles";

type Props = {
  states: { code: string; name: string }[];
  saved?: Application;
  zipError?: string;
  stateError?: string;
  locale: Locale;
};

type Lookup = { status: "idle" | "loading" | "unknown" | "failed" } | { status: "found"; place: Place };

/** ZIP code field that shows the matching city and state beside it. */
export function ZipField({ states, saved, zipError, stateError, locale }: Props) {
  const say = text[locale].form;
  const [lookup, setLookup] = useState<Lookup>(
    !saved ? { status: "idle" } : saved.zip && !saved.city ? { status: "unknown" } : { status: "found", place: saved },
  );
  const request = useRef<AbortController>(undefined);
  useEffect(() => () => request.current?.abort(), []);

  async function check(value: string) {
    request.current?.abort();
    const zip = value.match(/^\s*(\d{5})(-?\d{0,4})\s*$/)?.[1];
    if (!zip) return setLookup({ status: "idle" });
    const controller = (request.current = new AbortController());
    setLookup({ status: "loading" });
    try {
      const response = await fetch(`/api/zip/${zip}`, { signal: controller.signal });
      if (!response.ok) throw new Error(`Status ${response.status}`);
      const place: Place | null = await response.json();
      if (!controller.signal.aborted) setLookup(place ? { status: "found", place } : { status: "unknown" });
    } catch {
      if (!controller.signal.aborted) setLookup({ status: "failed" });
    }
  }

  // The server reports a state error only when the ZIP code didn't settle it.
  const chooseState = lookup.status === "unknown" || lookup.status === "failed" || (!!stateError && lookup.status === "idle");

  return (
    <div>
      <label htmlFor="zip" className="font-medium">{say.zip}</label>
      <div className="mt-2 flex items-center gap-4">
        <input
          id="zip"
          name="zip"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={10}
          required
          defaultValue={saved?.zip ?? undefined}
          onChange={(event) => check(event.target.value)}
          aria-invalid={zipError ? true : undefined}
          aria-describedby={zipError ? "zip-error zip-place" : "zip-place"}
          className={`${inputClass} mt-0! w-32! shrink-0 tabular-nums`}
        />
        <p id="zip-place" aria-live="polite" className="min-w-0 leading-snug">
          {lookup.status === "found" && (
            <span className="font-medium">{lookup.place.city ? `${lookup.place.city}, ` : ""}{licensing[lookup.place.state].name}</span>
          )}
          {lookup.status === "loading" && <span className="text-muted">{say.checking}</span>}
          {lookup.status === "unknown" && <span className="text-muted">{say.zipUnknown}</span>}
          {lookup.status === "failed" && <span className="text-muted">{say.zipFailed}</span>}
        </p>
      </div>
      {zipError && <FieldError id="zip-error">{zipError}</FieldError>}

      {chooseState && (
        <div className="mt-4">
          <label htmlFor="state" className="font-medium">{say.state}</label>
          <select
            id="state"
            name="state"
            autoComplete="address-level1"
            required
            defaultValue={saved?.state ?? ""}
            aria-invalid={stateError ? true : undefined}
            aria-describedby={stateError ? "state-error" : undefined}
            className={inputClass}
          >
            <option value="" disabled>{say.chooseState}</option>
            {states.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
          </select>
          {stateError && <FieldError id="state-error">{stateError}</FieldError>}
        </div>
      )}
    </div>
  );
}
