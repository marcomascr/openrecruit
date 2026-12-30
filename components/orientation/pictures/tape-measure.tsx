import { DARK, LIGHT, Sheet, YELLOW, type PictureProps } from "./parts";

const ticks = Array.from({ length: 15 }, (_, i) => 168 + i * 8);

export default function TapeMeasure({ alt }: PictureProps) {
  return (
    <Sheet alt={alt}>
      {/* The strip, its marks and the hook */}
      <rect x={140} y={160} width={148} height={18} />
      {ticks.map((x, i) => <path key={x} d={`M${x} 160 v${i % 4 === 0 ? 12 : 6}`} strokeWidth={2.5} />)}
      <path d="M284 156 H294 V194 H286 V178" fill={LIGHT} />
      {/* The case */}
      <path d="M34 178 V82 Q34 56 60 56 H112 Q150 58 154 100 V178 Q154 184 148 184 H40 Q34 184 34 178 Z" fill={DARK} />
      <circle cx={92} cy={118} r={42} fill={YELLOW} />
      <circle cx={92} cy={118} r={27} />
      <circle cx={92} cy={118} r={5} fill="#000" />
      {/* Lock button */}
      <path d="M132 58 L150 74 L158 66 Q156 52 142 48 Z" fill="#000" />
    </Sheet>
  );
}
