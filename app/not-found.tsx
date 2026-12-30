import { Button } from "@/components/Button";
import { PageShell } from "@/components/PageShell";
import { SiteFrame } from "@/components/SiteFrame";

export default function NotFound() {
  return (
    <SiteFrame>
      <PageShell title="Page not found." intro="That page doesn’t exist or has moved.">
        <Button href="/">Back to Home</Button>
      </PageShell>
    </SiteFrame>
  );
}
