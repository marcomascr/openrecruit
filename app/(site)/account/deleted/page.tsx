import type { Metadata } from "next";
import { Button } from "@/components/Button";
import { PageShell } from "@/components/PageShell";

export const metadata: Metadata = { title: "Application Deleted", robots: { index: false } };

export default function Deleted() {
  return (
    <PageShell title="Application deleted." intro="Your information has been removed and you’re signed out. You can apply again at any time.">
      <Button href="/">Back to Home</Button>
    </PageShell>
  );
}
