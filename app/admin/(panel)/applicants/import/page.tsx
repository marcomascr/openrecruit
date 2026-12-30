import type { Metadata } from "next";
import Link from "next/link";
import { ImportResumes } from "@/components/admin/ImportResumes";
import { PageHeader } from "@/components/admin/PageHeader";
import { requireAdmin } from "@/lib/auth";
import { states } from "@/lib/licensing";

export const metadata: Metadata = { title: "Import resumes" };

export default async function Import() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="Import resumes">
        <Link href="/admin" className="py-2 text-[0.8125rem] underline underline-offset-4">All candidates</Link>
      </PageHeader>
      <div className="max-w-[80rem] px-4 pt-6 pb-20 sm:px-6">
        <ImportResumes states={states} />
      </div>
    </>
  );
}
