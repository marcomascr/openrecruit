import { DARK, Floor, LIGHT, Person, Sheet, YELLOW, type PictureProps } from "./parts";

const rays = Array.from({ length: 12 }, (_, i) => i * 30);

export default function Heat({ alt }: PictureProps) {
  return (
    <Sheet alt={alt}>
      <circle cx={262} cy={52} r={24} fill={YELLOW} />
      {rays.map((a) => <path key={a} d="M32 0 H42" transform={`translate(262 52) rotate(${a})`} />)}
      {/* Shade on the ground, and the canopy that makes it */}
      <path d="M22 216 H206 L190 228 H12 Z" fill={LIGHT} stroke="none" />
      <path d="M32 72 V214 M190 72 V214" strokeWidth={7} />
      <path d="M20 74 L56 26 H166 L202 74 Z" fill={DARK} />
      <path d="M20 74 V88 H202 V74" fill={LIGHT} />
      <Floor y={216} />
      {/* Water cooler on a stand */}
      <rect x={132} y={168} width={46} height={46} />
      <path d="M137 118 H173 V168 H137 Z" fill={YELLOW} />
      <rect x={133} y={108} width={44} height={11} rx={3} fill="#000" />
      <path d="M150 158 H160 V164" fill="none" strokeWidth={5} />
      <Person x={82} y={214} scale={0.98} skin={LIGHT} arms={["M-11 -100 L-19 -76 L-17 -55", "M11 -100 L30 -92 L23 -116"]} />
      {/* Bottle at the mouth */}
      <g transform="translate(106 96) rotate(-62)">
        <rect x={-6} y={-6} width={12} height={24} rx={3} />
        <rect x={-3.5} y={-13} width={7} height={8} fill="#000" strokeWidth={2} />
      </g>
      <circle cx={104} cy={101} r={5.5} fill={LIGHT} strokeWidth={3.5} />
    </Sheet>
  );
}
