import { DARK, Floor, LIGHT, Limb, Sheet, YELLOW, type PictureProps } from "./parts";

export default function Factory({ alt }: PictureProps) {
  return (
    <Sheet alt={alt}>
      {/* Overhead pipes on hangers */}
      <path d="M60 12 V30 M160 12 V30 M260 12 V30" />
      <Limb d="M12 38 H308" fill={LIGHT} width={14} cap="butt" />
      <Limb d="M12 62 H214 Q226 62 226 74 V100" fill="#fff" width={9} cap="butt" />
      {/* Tank */}
      <path d="M36 108 Q36 88 66 88 Q96 88 96 108 V178 H36 Z" fill={LIGHT} />
      <path d="M36 126 H96 M44 178 V194 M88 178 V194" />
      <circle cx={66} cy={148} r={11} />
      <path d="M66 148 L72 142" strokeWidth={3} />
      <Limb d="M66 88 V66" fill="#fff" width={9} cap="butt" />
      {/* Press with a control box */}
      <rect x={122} y={104} width={60} height={90} fill={DARK} />
      <rect x={132} y={114} width={40} height={24} />
      <path d="M152 114 V128 M142 134 H162" strokeWidth={7} />
      <rect x={114} y={150} width={76} height={12} fill={YELLOW} />
      {/* Big motor */}
      <rect x={206} y={100} width={40} height={16} fill={YELLOW} />
      <rect x={202} y={116} width={76} height={64} rx={10} />
      <path d="M216 116 V180 M230 116 V180 M244 116 V180" strokeWidth={3} />
      <path d="M278 138 H298 V158 H278 Z" fill={DARK} />
      <path d="M208 180 H274 V194 H208 Z" fill={LIGHT} />
      <Floor y={194} />
      {/* Marked walkway */}
      <path d="M12 206 H308 V228 H12 Z" stroke="none" fill={LIGHT} />
      <path d="M12 206 H308 M12 228 H308" stroke="#000" strokeWidth={8} strokeLinecap="butt" />
      <path d="M12 206 H308 M12 228 H308" stroke={YELLOW} strokeWidth={4} strokeLinecap="butt" />
    </Sheet>
  );
}
