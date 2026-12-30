"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { PictureName } from "@/content/orientation/types";
import type { PictureProps } from "./parts";

// One download per picture, so a phone only fetches the ones it shows.
const files: Record<PictureName, () => Promise<{ default: ComponentType<PictureProps> }>> = {
  "early-start": () => import("./early-start"),
  "morning-meeting": () => import("./morning-meeting"),
  house: () => import("./house"),
  office: () => import("./office"),
  factory: () => import("./factory"),
  crew: () => import("./crew"),
  "supply-cart": () => import("./supply-cart"),
  "closed-panel": () => import("./closed-panel"),
  "clean-up": () => import("./clean-up"),
  heat: () => import("./heat"),
  ladder: () => import("./ladder"),
  "team-lift": () => import("./team-lift"),
  hearing: () => import("./hearing"),
  "linemans-pliers": () => import("./linemans-pliers"),
  "wire-strippers": () => import("./wire-strippers"),
  "tape-measure": () => import("./tape-measure"),
  "torpedo-level": () => import("./torpedo-level"),
  "conduit-bender": () => import("./conduit-bender"),
};

/** Stands in when a picture can't be fetched, for example on a weak signal. */
const Missing = ({ alt }: PictureProps) => <p className="flex h-full items-center justify-center bg-paper p-4 text-center text-sm text-muted">{alt}</p>;

const pictures = Object.fromEntries(Object.entries(files).map(([name, load]) => [name, dynamic(() => load().catch(() => ({ default: Missing })))])) as Record<PictureName, ComponentType<PictureProps>>;
export const pictureNames = Object.keys(files) as PictureName[];

/** Fetches a picture ahead of time, so the next screen shows it at once. */
export const preload = (name: PictureName) => void files[name]().catch(() => {});

/** Keeps its space while loading, so the text below never jumps. */
export function Picture({ name, alt, className = "" }: { name: PictureName; alt: string; className?: string }) {
  const Drawing = pictures[name];
  return (
    <div className={`aspect-4/3 ${className}`}>
      <Drawing alt={alt} />
    </div>
  );
}
