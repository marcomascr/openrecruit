import { DARK, Floor, LIGHT, Person, Sheet, type PictureProps } from "./parts";

export default function Crew({ alt }: PictureProps) {
  return (
    <Sheet alt={alt}>
      <Floor y={216} />
      <Person x={52} y={214} scale={1.1} skin={LIGHT} />
      <Person x={124} y={214} scale={1.22} hat="#fff" skin={DARK} shirt={LIGHT} arms={["M-11 -100 L-24 -80 L-12 -62", "M11 -100 L24 -80 L12 -62"]} />
      <Person x={196} y={214} scale={1.05} flip />
      <Person x={266} y={214} scale={1.16} flip hat="#fff" skin={LIGHT} shirt={DARK} arms={["M-11 -100 L-24 -80 L-12 -62", "M11 -100 L18 -76 L16 -54"]} />
    </Sheet>
  );
}
