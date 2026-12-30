import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ApplicationForm } from "@/components/ApplicationForm";
import { Button } from "@/components/Button";
import { submitClass } from "@/components/formStyles";
import { PageShell } from "@/components/PageShell";
import { currentByEmail } from "@/lib/applicants";
import { getSessionEmail } from "@/lib/auth";
import { sectionIds } from "@/content/orientation/types";
import { ui } from "@/content/orientation/ui";
import { formatDay } from "@/lib/format";
import { orientationOpen } from "@/lib/flags";
import { getOrientation } from "@/lib/orientation";
import { licenseGuidance, licensing, states } from "@/lib/licensing";
import { links } from "@/lib/site";
import { deleteApplication, signOut, updateApplication } from "./actions";

export const metadata: Metadata = { title: "Your Application", robots: { index: false } };

export default async function Account() {
  const email = await getSessionEmail();
  if (!email) redirect("/login");

  const row = await currentByEmail(getCloudflareContext().env.DB, email);

  const signOutForm = (
    <form action={signOut}>
      <button type="submit" className="min-h-11 cursor-pointer underline underline-offset-4">Sign out</button>
    </form>
  );

  if (!row) {
    return (
      <PageShell title="Your application." intro="There’s no application under this email address.">
        <Button href={links.apply}>Apply as a Candidate</Button>
        <div className="mt-6">{signOutForm}</div>
      </PageShell>
    );
  }

  const place = licensing[row.state];
  const orientation = orientationOpen ? await getOrientation(getCloudflareContext().env.DB, email) : null;
  // A guess from a phone number isn't theirs until they sign in on that device.
  const progress = orientation?.unconfirmed ? null : orientation;

  return (
    <PageShell title="Your application." intro="Keep this up to date so contractors see the right information.">
      <div className="grid gap-16 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-7">
          <ApplicationForm
            states={states}
            action={updateApplication}
            saved={row}
          />
        </div>
        <div className="lg:col-span-4 lg:col-start-9">
          {orientationOpen && (
            <section aria-labelledby="orientation-title" className="mb-12 border-t border-black pt-5">
              <h2 id="orientation-title" className="text-lg font-medium tracking-[-0.02em]">Day One Ready</h2>
              <p className="mt-3 leading-relaxed text-muted">
                {progress?.completedAt
                  ? `Orientation completed ${formatDay(progress.completedAt)}.`
                  : progress?.done
                    ? `${progress.done} of ${sectionIds.length} sections completed.`
                    : "A free orientation for new electrician’s helpers, in English and Spanish."}
              </p>
              <Button href={ui[row.languages === "es" ? "es" : "en"].path} variant="secondary" className="mt-6">Open Orientation</Button>
            </section>
          )}
          {row.licensed === false && (
            <section aria-labelledby="license-title" className="mb-12 border-t border-black pt-5">
              <h2 id="license-title" className="text-lg font-medium tracking-[-0.02em]">Get licensed in {place.name}</h2>
              <p className="mt-3 leading-relaxed text-muted">{licenseGuidance(place)}</p>
              <Button href={place.url} variant="secondary" className="mt-6">See Licensing Steps</Button>
            </section>
          )}
          <section aria-labelledby="account-title" className="border-t border-black pt-5">
            <h2 id="account-title" className="text-lg font-medium tracking-[-0.02em]">Account</h2>
            <div className="mt-2">{signOutForm}</div>
            <details>
              <summary className="min-h-11 cursor-pointer py-2.5 underline underline-offset-4">Delete my application</summary>
              <p className="mt-2 leading-relaxed text-muted">This permanently removes your information from our applicant records. It can’t be undone.</p>
              <form action={deleteApplication} className="mt-4">
                <button type="submit" className={submitClass}>Delete Permanently</button>
              </form>
            </details>
          </section>
        </div>
      </div>
    </PageShell>
  );
}
