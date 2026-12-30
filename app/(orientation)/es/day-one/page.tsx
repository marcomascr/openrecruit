import { orientationMetadata, WelcomePage } from "@/components/orientation/OrientationPages";

export const metadata = orientationMetadata("es");

export default function DayOne() {
  return <WelcomePage locale="es" />;
}
