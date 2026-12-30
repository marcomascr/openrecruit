import { orientationMetadata, SectionPage } from "@/components/orientation/OrientationPages";

export const metadata = orientationMetadata("en");

export default function Section({ params }: { params: Promise<{ section: string }> }) {
  return <SectionPage locale="en" params={params} />;
}
