import { readySections, sectionIds } from "@/content/orientation/types";
import { ui } from "@/content/orientation/ui";

/** The six sections, marking any that aren't written yet. `className` sets the line color and `muted` the quiet text color. */
export function OrientationSections({ className, muted }: { className: string; muted: string }) {
  return (
    <ol className={`border-b ${className}`}>
      {sectionIds.map((id) => (
        <li key={id} className={`flex flex-wrap items-baseline justify-between gap-x-4 border-t py-4 text-lg tracking-[-0.01em] md:text-xl ${className}`}>
          {ui.en.sections[id]}
          {!readySections.includes(id) && <span className={`text-sm tracking-normal ${muted}`}>{ui.en.soon}</span>}
        </li>
      ))}
    </ol>
  );
}
