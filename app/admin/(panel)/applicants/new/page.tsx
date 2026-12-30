import type { Metadata } from "next";
import Link from "next/link";
import { addCandidate } from "@/app/admin/actions";
import { PageHeader } from "@/components/admin/PageHeader";
import { ApplicationForm } from "@/components/ApplicationForm";
import { requireAdmin } from "@/lib/auth";
import { states } from "@/lib/licensing";

export const metadata: Metadata = { title: "Add candidate" };

export default async function AddCandidate() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="Add candidate">
        <div className="flex items-center gap-4">
          <Link href="/admin" className="py-2 text-[0.8125rem] underline underline-offset-4">All candidates</Link>
          <Link href="/admin/applicants/import" className="inline-flex min-h-9 items-center border border-black px-3.5 text-[0.8125rem] font-medium transition-colors hover:bg-black hover:text-white">Import resumes</Link>
        </div>
      </PageHeader>
      <div className="max-w-4xl px-4 pt-6 pb-20 sm:px-6">
        <p className="mb-6 max-w-2xl leading-relaxed text-muted">
          For someone you spoke with who hasn’t applied. Get their OK first, including to share their details with contractors. No email is sent to them.
        </p>
        <ApplicationForm states={states} action={addCandidate} canEditEmail />
      </div>
    </>
  );
}
