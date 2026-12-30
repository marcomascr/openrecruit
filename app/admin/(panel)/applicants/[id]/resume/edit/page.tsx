import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/admin/PageHeader";
import { ResumePanel } from "@/components/admin/ResumePanel";
import { getApplicant } from "@/lib/applicants";
import { requireAdmin } from "@/lib/auth";
import { getCallRecord } from "@/lib/calls";
import { getFile } from "@/lib/resume-files";

export const metadata: Metadata = { title: "Edit resume" };

export default async function EditResume({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = Number((await params).id);
  const { DB } = getCloudflareContext().env;
  const person = Number.isSafeInteger(id) ? await getApplicant(DB, id) : null;
  if (!person) notFound();
  const { current } = person;
  if (current.id !== id) redirect(`/admin/applicants/${current.id}/resume/edit`);
  const [{ calls, resume }, file] = await Promise.all([getCallRecord(DB, current.email), getFile(DB, current.email)]);

  return (
    <>
      <PageHeader title={`Resume for ${current.name}`}>
        <Link href={`/admin/applicants/${id}`} prefetch={false} className="py-2 text-sm underline underline-offset-4">Back to candidate</Link>
      </PageHeader>
      <div className="max-w-[80rem] px-4 pt-6 pb-20 sm:px-6">
        <ResumePanel applicant={current} calls={calls} resume={resume} file={file} />
      </div>
    </>
  );
}
