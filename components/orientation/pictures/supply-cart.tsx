import { DARK, Floor, LIGHT, Person, Sheet, Spool, YELLOW, type PictureProps } from "./parts";

export default function SupplyCart({ alt }: PictureProps) {
  return (
    <Sheet alt={alt}>
      <Floor y={216} />
      {/* Cart */}
      <path d="M126 100 H138 V190" fill="none" strokeWidth={6} />
      <Spool x={262} y={182} size={56} />
      <rect x={148} y={132} width={78} height={50} fill={LIGHT} />
      <path d="M148 148 H226 M187 132 V148" strokeWidth={3} />
      <rect x={160} y={98} width={54} height={34} />
      <path d="M160 109 H214 M187 98 V109" strokeWidth={3} />
      <rect x={132} y={182} width={164} height={11} fill={YELLOW} />
      {[156, 272].map((x) => <g key={x}><circle cx={x} cy={204} r={11} fill="#000" /><circle cx={x} cy={204} r={3} fill="#fff" stroke="none" /></g>)}
      <Person
        x={76}
        y={214}
        scale={1.2}
        skin={DARK}
        arms={["M-6 -100 L12 -84 L41 -92", "M8 -100 L20 -80 L41 -94"]}
        legs={["M-7 -58 L-14 -34 L-28 -10", "M7 -58 L16 -34 L16 -8"]}
        boots={[[-28, 0], [16, 0]]}
      />
    </Sheet>
  );
}
