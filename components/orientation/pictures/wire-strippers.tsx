import { DARK, LIGHT, Limb, Sheet, YELLOW, type PictureProps } from "./parts";

const notches = [[-92, 2.6], [-82, 3.2], [-71, 3.9], [-59, 4.7], [-46, 5.6]] as const;

export default function WireStrippers({ alt }: PictureProps) {
  return (
    <Sheet alt={alt}>
      <g transform="translate(138 118) rotate(52)">
        <Limb d="M-7 -14 C-30 14 -32 60 -15 118" fill={YELLOW} width={11} />
        <Limb d="M7 -14 C30 14 32 60 15 118" fill={YELLOW} width={11} />
        {/* Long, flat jaws with a row of notches between them */}
        <path d="M0 -116 H-8 L-15 -104 L-17 -30 Q-17 -14 -8 -8 H0 Z" fill={LIGHT} />
        <path d="M0 -116 H8 L15 -104 L17 -30 Q17 -14 8 -8 H0 Z" fill={LIGHT} />
        <path d="M-5 -110 H5 M-5 -104 H5" strokeWidth={2.5} />
        {notches.map(([y, r]) => <circle key={y} cy={y} r={r} strokeWidth={2.5} />)}
        <circle cy={-24} r={9} fill={DARK} />
        <path d="M-5 -24 H5" strokeWidth={3} />
      </g>
      {/* A wire with its end stripped */}
      <Limb d="M24 44 C54 26 78 58 104 38" fill={YELLOW} width={9} cap="butt" />
      <path d="M106 37 L128 24" strokeWidth={7} />
      <path d="M106 37 L128 24" stroke={LIGHT} strokeWidth={2.5} />
    </Sheet>
  );
}
