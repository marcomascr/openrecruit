import { DARK, LIGHT, Limb, Person, Sheet, YELLOW, type PictureProps } from "./parts";

export default function Hearing({ alt }: PictureProps) {
  return (
    <Sheet alt={alt}>
      {/* A low space between a floor and pipes */}
      <path d="M12 214 H308" />
      <rect x={12} y={12} width={296} height={18} fill={DARK} />
      <Limb d="M12 46 H308" fill={LIGHT} width={13} cap="butt" />
      <Limb d="M246 46 V214" fill={LIGHT} width={13} cap="butt" />
      <rect x={270} y={30} width={38} height={184} fill={LIGHT} />
      {/* Noise */}
      <path d="M210 88 q10 14 0 28 M222 80 q16 22 0 44" fill="none" />
      <Person
        x={126}
        y={236}
        scale={1.16}
        skin={LIGHT}
        gloves
        earmuffs
        arms={["M-6 -100 L10 -80 L34 -84", "M8 -100 L16 -72 L42 -70"]}
        legs={["M-7 -58 L2 -28 L-28 -26", "M7 -58 L32 -52 L32 -28"]}
        boots={[[-34, -20], [32, -20]]}
      />
      <Limb d="M176 154 L198 146" fill={YELLOW} width={6} />
    </Sheet>
  );
}
