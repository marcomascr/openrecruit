import type { Metadata } from "next";
import { HostRoom } from "@/components/interview/HostRoom";

export const metadata: Metadata = { title: "Video interview", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** The interviewer's side, shown inside the Mac app. The key after the # is checked by the room, not here. */
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  return <HostRoom token={(await params).token} />;
}
