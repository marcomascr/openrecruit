import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/admin/PageHeader";
import { ScheduledCallRow } from "@/components/admin/NextCalls";
import { requireAdmin } from "@/lib/auth";
import { upcomingCalls } from "@/lib/calls";
import { formatPhone } from "@/lib/contact";

export const metadata: Metadata = { title: "Calls" };

export default async function Calls() {
  await requireAdmin();
  const { env } = getCloudflareContext();
  const upcoming = await upcomingCalls(env.DB);
  const now = new Date().toISOString();
  const groups = [
    { title: "Overdue", calls: upcoming.filter((c) => c.at < now) },
    { title: "Coming up", calls: upcoming.filter((c) => c.at >= now) },
  ];

  return (
    <>
      <PageHeader title="Calls" />
      <div className="max-w-[56rem] px-4 pt-6 pb-20 sm:px-6">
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

      </div>
    </>
  );
}
