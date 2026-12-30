"use client";

import { useSyncExternalStore } from "react";
import type { SectionId } from "@/content/orientation/types";

/** What this browser remembers. Nothing here identifies anyone. */
export type Saved = {
  /** Section id to the time it was completed. */
  done: Partial<Record<SectionId, string>>;
  /** The screen to come back to in each section. */
  at: Partial<Record<SectionId, string>>;
  /** They left their details or chose to skip, so don't ask again. */
  asked?: boolean;
  /** Which account this belongs to, scrambled. Keeps two people on a shared phone apart. */
  account?: string;
};

const KEY = "day-one";
const EMPTY: Saved = { done: {}, at: {} };
const listeners = new Set<() => void>();
let raw: string | null = null;
let current = EMPTY;
/** Set when the browser blocks storage, as some private windows do. Progress then lasts until the page closes. */
let blocked = false;

function read(): Saved {
  if (blocked) return current;
  try {
    const next = localStorage.getItem(KEY);
    if (next !== raw) {
      raw = next;
      const value = JSON.parse(next ?? "null");
      current = value && typeof value === "object" ? { ...EMPTY, ...value } : EMPTY;
    }
  } catch {
    current = EMPTY;
  }
  return current;
}

export function save(change: (saved: Saved) => Saved) {
  const next = change(read());
  try {
    raw = JSON.stringify(next);
    localStorage.setItem(KEY, raw);
  } catch {
    blocked = true;
  }
  current = next;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Null while the page is still loading, so nothing flashes the wrong state. */
export const useSaved = () => useSyncExternalStore<Saved | null>(subscribe, read, () => null);
export const readSaved = read;
