import { ReceivedPage, receivedMetadata, type ReceivedProps } from "@/components/ReceivedPage";

export const metadata = receivedMetadata("es");

export default function Received(props: ReceivedProps) {
  return <ReceivedPage locale="es" {...props} />;
}
