import type { PictureName, ToolName } from "../types";

/** What each scene shows, for people who can't see it. Tools are described in tools.ts. */
export const scenes: Record<Exclude<PictureName, ToolName>, string> = {
  "early-start": "A work van with a ladder on its roof, parked as the sun comes up.",
  "morning-meeting": "A crew leader with a clipboard talks to three workers in hard hats and vests.",
  house: "A new house with its wood frame showing and no walls yet.",
  office: "An office hallway with a ceiling tile removed, showing pipes above it and a ladder below.",
  factory: "A factory floor with large machines, thick pipes overhead, and a marked walkway.",
  crew: "Four workers in hard hats, vests and safety glasses standing side by side.",
  "supply-cart": "A helper pushes a cart loaded with boxes and a spool of wire.",
  "closed-panel": "A closed electrical panel on a wall, with a raised hand in front of it that means stop.",
  "clean-up": "A worker sweeps scrap into a pile beside a trash bin.",
  heat: "A worker drinks water in the shade of a canopy while the sun shines outside it.",
  ladder: "A worker stands on a stepladder with both feet on a step while working near the ceiling.",
  "team-lift": "Two workers lift a large box together, one on each side, with bent knees.",
  hearing: "A worker kneels in a tight space wearing ear protection, safety glasses and gloves.",
};
