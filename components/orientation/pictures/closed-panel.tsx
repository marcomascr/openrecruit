import { DARK, LIGHT, Limb, Sheet, YELLOW, type PictureProps } from "./parts";

export default function ClosedPanel({ alt }: PictureProps) {
  return (
    <Sheet alt={alt}>
      {/* Pipes into the top of the box */}
      <Limb d="M62 10 V40" fill={LIGHT} width={9} cap="butt" />
      <Limb d="M92 10 V40" fill={LIGHT} width={9} cap="butt" />
      <rect x={26} y={36} width={124} height={184} rx={3} fill={LIGHT} />
      <rect x={38} y={50} width={100} height={156} />
      <rect x={122} y={120} width={9} height={20} fill="#000" />
      {/* Warning sign for electricity */}
      <path d="M84 70 L112 116 H56 Z" fill={YELLOW} />
      <path d="M87 82 L78 98 H85 L81 110 L92 94 H85 Z" fill="#000" stroke="none" />
      {/* Raised hand */}
      <g transform="translate(228 128)">
        <Limb d="M4 96 V62" fill={YELLOW} width={40} cap="butt" />
        <path
          d="M-26 26 V-34 Q-26 -43 -19 -43 Q-12 -43 -12 -34 V-52 Q-12 -61 -5 -61 Q3 -61 3 -52 V-55 Q3 -64 10 -64 Q18 -64 18 -55 V-44 Q18 -52 25 -52 Q32 -52 32 -44 V32 Q32 62 6 62 Q-14 62 -26 44 L-46 12 Q-51 3 -44 -1 Q-38 -4 -32 4 Z"
        />
        <path d="M-12 -34 V2 M3 -52 V0 M18 -44 V2" fill="none" />
        <path d="M-22 78 H30" stroke={DARK} strokeWidth={5} />
      </g>
    </Sheet>
  );
}
