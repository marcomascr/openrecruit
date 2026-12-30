import { orientationMetadata, SectionPage } from "@/components/orientation/OrientationPages";

export const metadata = orientationMetadata("es");

export default function Section({ params }: { params: Promise<{ section: string }> }) {
  return <SectionPage locale="es" params={params} />;
}
