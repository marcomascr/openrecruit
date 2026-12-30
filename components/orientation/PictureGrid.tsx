"use client";

import { scenes, tools } from "@/content/orientation/en";
import { toolNames, type ToolName } from "@/content/orientation/types";
import { Picture, pictureNames } from "./pictures";

const isTool = (name: string): name is ToolName => (toolNames as readonly string[]).includes(name);

export function PictureGrid() {
  return (
    <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {pictureNames.map((name) => {
        const describes = isTool(name) ? tools[name].looks : scenes[name];
        return (
          <li key={name} className="border border-line p-4">
            <Picture name={name} alt="" />
            <p className="mt-3 font-medium">{isTool(name) ? tools[name].name : name}</p>
            <p className="mt-0.5 text-sm leading-relaxed text-muted">{describes}</p>
          </li>
        );
      })}
    </ul>
  );
}
