import { orientationMetadata, WelcomePage } from "@/components/orientation/OrientationPages";

export const metadata = orientationMetadata("en");

export default function DayOne() {
  return <WelcomePage locale="en" />;
}
