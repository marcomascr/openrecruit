import type { Metadata, Viewport } from "next";
import { CandidateRoom } from "@/components/interview/CandidateRoom";
import { interviewInfo } from "@/lib/interviews";
import { getSite } from "@/lib/site-page";

export const metadata: Metadata = {
  title: "Video interview",
  description: "Join your video interview.",
  // The address is private, so it stays out of search results and isn't passed to other sites.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export const viewport: Viewport = { themeColor: "#080808", viewportFit: "cover" };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [info, site] = await Promise.all([interviewInfo(token), getSite()]);
  return <CandidateRoom token={token} language={info?.language ?? "en"} open={!!info} business={site.name} email={site.recruiterEmail} />;
}
