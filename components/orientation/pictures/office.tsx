import { DARK, LIGHT, Limb, Sheet, YELLOW, type PictureProps } from "./parts";

export default function Office({ alt }: PictureProps) {
  return (
    <Sheet alt={alt}>
      {/* Hallway in perspective */}
      <path d="M12 12 H308 V228 H12 Z" />
      <path d="M12 12 L112 72 H208 L308 12 Z" fill={LIGHT} />
      <path d="M12 228 L112 168 H208 L308 228 Z" fill={LIGHT} />
      <rect x={112} y={72} width={96} height={96} />
      <rect x={144} y={104} width={32} height={64} fill={DARK} />
      <circle cx={169} cy={138} r={2} fill="#fff" stroke="none" />
      {/* Ceiling grid */}
      <path d="M62 42 H258 M88 58 H232 M110 12 L144 72 M210 12 L176 72" strokeWidth={3} />
      {/* The open tile and what is above it */}
      <path d="M111 14 H209 L193 41 H127 Z" fill="#000" />
      <Limb d="M118 24 H202" fill={YELLOW} width={5} cap="butt" />
      <Limb d="M124 35 H196" fill="#fff" width={3} cap="butt" />
      {/* Doors and a window on the side walls */}
      <path d="M34 214 V96 L66 104 V196" />
      <path d="M84 120 L100 122 V148 L84 152 Z" fill={YELLOW} />
      <path d="M286 214 V96 L254 104 V196" />
      {/* Stepladder under the opening */}
      <path d="M176 96 L200 212 M184 96 L214 204" strokeWidth={6} />
      <path d="M152 96 H184 L178 88 H150 Z" fill={YELLOW} />
      <path d="M154 98 L132 216 M180 98 L196 216" strokeWidth={7} />
      <path d="M150 122 H184 M146 146 H187 M141 170 H190 M137 194 H193" strokeWidth={5} />
    </Sheet>
  );
}
