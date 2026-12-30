import { DARK, LIGHT, Sheet, YELLOW, type PictureProps } from "./parts";

/** A vial with a bubble resting between its two lines. */
function Vial({ x, turn = 0, length = 46, off = 0 }: { x: number; turn?: number; length?: number; off?: number }) {
  return (
    <g transform={`translate(${x} 120)`}>
      <circle r={length / 2 + 5} />
      <g transform={`rotate(${turn})`} strokeWidth={3}>
        <rect x={-length / 2} y={-9} width={length} height={18} rx={8} fill={YELLOW} />
        <ellipse cx={off} rx={7} ry={5} />
        <path d="M-10 -9 V9 M10 -9 V9" />
      </g>
    </g>
  );
}

export default function TorpedoLevel({ alt }: PictureProps) {
  return (
    <Sheet alt={alt}>
      <path d="M12 112 L52 88 H268 L308 112 V152 H12 Z" fill={DARK} />
      <path d="M12 142 H308 V152 H12 Z" fill={LIGHT} />
      <Vial x={78} turn={90} length={32} off={-9} />
      <g transform="translate(160 113)">
        <rect x={-42} y={-17} width={84} height={34} rx={4} />
        <rect x={-34} y={-10} width={68} height={20} rx={9} fill={YELLOW} strokeWidth={3} />
        <ellipse rx={11} ry={6} strokeWidth={3} />
        <path d="M-14 -10 V10 M14 -10 V10" strokeWidth={3} />
      </g>
      <Vial x={242} turn={-45} length={32} off={8} />
    </Sheet>
  );
}
