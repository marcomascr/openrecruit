import { ReceivedPage, receivedMetadata, type ReceivedProps } from "@/components/ReceivedPage";

export const metadata = receivedMetadata("en");

export default function Received(props: ReceivedProps) {
  return <ReceivedPage locale="en" {...props} />;
}
