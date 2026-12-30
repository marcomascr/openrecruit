import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/components/admin/ActionButton";
import { PageHeader } from "@/components/admin/PageHeader";
import { ScheduledCallRow } from "@/components/admin/NextCalls";
import { requireAdmin } from "@/lib/auth";
import { upcomingCalls } from "@/lib/calls";
import { formatPhone } from "@/lib/contact";
import { isListening } from "@/lib/quo";
import { connectQuo } from "../../call-actions";

export const metadata: Metadata = { title: "Calls" };

export default async function Calls() {
  await requireAdmin();
  const { env } = getCloudflareContext();
  const [upcoming, listening] = await Promise.all([upcomingCalls(env.DB), isListening(env)]);
  const now = new Date().toISOString();
  const groups = [
    { title: "Overdue", calls: upcoming.filter((c) => c.at < now) },
    { title: "Coming up", calls: upcoming.filter((c) => c.at >= now) },
  ];

  return (
    <>
      <PageHeader title="Calls" />
      <div className="grid max-w-[80rem] gap-12 px-4 pt-6 pb-20 sm:px-6 xl:grid-cols-[minmax(0,1fr)_22rem] xl:gap-20">
        <div>
          {!upcoming.length && <p className="max-w-xl leading-relaxed text-muted">No calls scheduled. Open a candidate to schedule the next one.</p>}
          {groups.filter((g) => g.calls.length).map((group) => (
            <section key={group.title} aria-label={group.title} className="mb-8">
              <h2 className="text-xl font-semibold tracking-[-0.02em]">{group.title}</h2>
              <ul className="mt-3 border-t border-line">
                {group.calls.map((call) => (
                  <ScheduledCallRow key={call.id} call={call}>
                    <p>
                      <Link href={`/admin/applicants/${call.applicant}`} prefetch={false} className="underline underline-offset-4">{call.name}</Link>,{" "}
                      <a href={`tel:${call.phone.replace(/[^\d+]/g, "")}`} className="underline underline-offset-4">{formatPhone(call.phone)}</a>
                    </p>
                  </ScheduledCallRow>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <section aria-labelledby="quo-title" className="border-t border-black pt-4">
          <h2 id="quo-title" className="text-xl font-semibold tracking-[-0.02em]">Quo</h2>
          <p className="mt-3 mb-5 leading-relaxed text-muted">
            {!env.QUO_API_KEY
              ? "Not set up yet. In Quo, open Workspace Settings, then API, and create a key. Then follow the calling steps in Business settings."
              : listening
                ? "Connected. New transcripts from calls with candidates arrive by themselves. Calls with anyone else are never saved."
                : "Your key is saved. Connect to have new transcripts arrive by themselves."}
          </p>
          {env.QUO_API_KEY && <ActionButton action={connectQuo} label={listening ? "Reconnect" : "Connect Quo"} busy="Connecting…" primary={!listening} />}
        </section>
      </div>
    </>
  );
}
