import { sectionIds } from "@/content/orientation/types";
import { ui } from "@/content/orientation/ui";
import { formatDay } from "@/lib/format";
import type { Orientation } from "@/lib/orientation";

export function OrientationPanel({ orientation }: { orientation: Orientation | null }) {
  return (
    <section aria-labelledby="orientation-title">
      <h2 id="orientation-title" className="text-lg font-semibold tracking-[-0.02em]">Orientation</h2>
      {!orientation ? (
        <p className="mt-2 text-muted">Not started.</p>
      ) : (
        <>
          <p className="mt-2 font-medium">
            {orientation.completedAt ? `Orientation completed ${formatDay(orientation.completedAt)}` : `${orientation.done} of ${sectionIds.length} sections completed`}
          </p>
          {orientation.unconfirmed && <p className="mt-1 text-sm leading-relaxed text-muted">Matched by name and phone number, not confirmed. It may be someone else.</p>}
          <ul className="mt-2 text-sm">
            {sectionIds.map((id) => {
              const at = orientation.sections[id];
              return (
                <li key={id} className="flex justify-between gap-4 py-1">
                  <span className={at ? "" : "text-muted"}>{ui.en.sections[id]}</span>
                  <span className="shrink-0 text-muted">{at ? formatDay(at) : "Not yet"}</span>
                </li>
              );
            })}
          </ul>
          <p className="mt-1 text-sm text-muted">Language: {orientation.language === "es" ? "Spanish" : "English"}</p>
        </>
      )}
    </section>
  );
}
