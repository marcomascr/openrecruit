import { DARK, Floor, LIGHT, Person, Sheet, YELLOW, type PictureProps } from "./parts";

export default function MorningMeeting({ alt }: PictureProps) {
  return (
    <Sheet alt={alt}>
      <Floor y={216} />
      <Person x={64} y={214} scale={1.24} hat="#fff" skin={LIGHT} arms={["M-11 -100 L-18 -80 L14 -76", "M11 -100 L30 -96 L40 -116"]} />
      {/* Clipboard */}
      <g transform="translate(86 118) rotate(-14)">
        <rect x={-15} y={-20} width={30} height={40} rx={2} />
        <rect x={-7} y={-25} width={14} height={9} fill={YELLOW} strokeWidth={3} />
        <path d="M-8 -8 H8 M-8 0 H8 M-8 8 H4" strokeWidth={2.5} />
      </g>
      <Person x={178} y={214} scale={1.08} flip skin={DARK} />
      <Person x={228} y={214} scale={1.16} flip shirt={LIGHT} arms={["M-11 -100 L-22 -80 L2 -78", "M11 -100 L22 -82 L-4 -74"]} />
      <Person x={280} y={214} scale={1.02} flip skin={LIGHT} shirt={DARK} />
    </Sheet>
  );
}
