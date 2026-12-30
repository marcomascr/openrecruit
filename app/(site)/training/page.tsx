import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Button } from "@/components/Button";
import { PageShell } from "@/components/PageShell";
import { OrientationSections } from "@/components/OrientationSections";
import { ui } from "@/content/orientation/ui";
import { orientationOpen } from "@/lib/flags";
import { links } from "@/lib/site";

export const metadata: Metadata = {
  title: "Day One Ready: Free Orientation",
  description: "A free online orientation for people who want to start as an electrician’s helper. See what the job is like before your first day.",
  alternates: { canonical: "/training" },
};

/** Describes the orientation. The address is older than the orientation, and other sites may link to it. */
export default function Orientation() {
  if (!orientationOpen) notFound(); // next.config.ts sends people to the home page before this
  return (
    <PageShell title="Day One Ready." intro="A free online orientation for people who want to start as an electrician’s helper. In English and Spanish.">
      <div className="max-w-3xl">
        <OrientationSections className="border-line" muted="text-muted" />
        <p className="mt-8 leading-relaxed text-muted">{ui.en.notice}</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Button href={links.orientation}>Start the Free Orientation</Button>
          <Button href={links.orientationSpanish} variant="secondary"><span lang="es">Empezar en español</span></Button>
        </div>
      </div>
    </PageShell>
  );
}
