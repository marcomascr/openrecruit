import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { photoCredits } from "@/lib/photos";
import { getSite } from "@/lib/site-page";

export const metadata: Metadata = {
  title: "Credits",
  description: "Sources and licenses for the photographs and data on this website.",
  alternates: { canonical: "/photo-credits" },
};

const a = "underline underline-offset-4";

export default async function PhotoCredits() {
  const { name } = await getSite();
  return (
    <PageShell title="Credits">
      <p className="max-w-2xl leading-relaxed text-muted">
        Photographs by MTA Capital Construction Mega Projects, licensed under{" "}
        <a className={`text-black ${a}`} href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>. Each has been cropped, resized, and converted to black and white. The photographer and the people pictured are not affiliated with {name} and do not endorse it.
      </p>
      <ul className="mt-12 border-b border-line">
        {photoCredits.map((p) => (
          <li key={p.href} className="border-t border-line py-4">
            <a className={a} href={p.href}>{p.title}</a>
          </li>
        ))}
      </ul>
      <p className="mt-12 max-w-2xl leading-relaxed text-muted">
        ZIP code borders from the U.S. Census Bureau. ZIP code data from <a className={`text-black ${a}`} href="https://www.geonames.org/">GeoNames</a>, licensed under{" "}
        <a className={`text-black ${a}`} href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> and reformatted for this site.
      </p>
    </PageShell>
  );
}
