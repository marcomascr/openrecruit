import { DARK, Floor, LIGHT, Limb, Person, Sheet, YELLOW, type PictureProps } from "./parts";

export default function Ladder({ alt }: PictureProps) {
  return (
    <Sheet alt={alt}>
      <Floor y={222} />
      <path d="M12 14 H308" strokeWidth={6} />
      {/* Box on the ceiling */}
      <Limb d="M308 24 H206" fill={LIGHT} width={6} cap="butt" />
      <rect x={176} y={16} width={32} height={20} fill={LIGHT} />
      {/* Stepladder, side on: rear legs, spreader, then the steps */}
      <path d="M186 92 L236 220" strokeWidth={8} />
      <path d="M186 92 L236 220" stroke={LIGHT} strokeWidth={2} />
      <path d="M162 156 H211" strokeWidth={4} />
      <path d="M178 92 L128 220" strokeWidth={12} />
      <path d="M178 92 L128 220" stroke={YELLOW} strokeWidth={5} />
      <path d="M164 92 H200 V82 H164 Z" fill={YELLOW} />
      {[120, 146, 172, 198].map((y) => {
        const x = 178 - ((y - 92) * 50) / 128;
        return <path key={y} d={`M${x - 13} ${y} H${x + 5}`} strokeWidth={6} />;
      })}
      <Person
        x={145}
        y={169}
        scale={0.92}
        skin={DARK}
        arms={["M-6 -100 L16 -96 L30 -88", "M8 -102 L26 -118 L38 -146"]}
        legs={["M-7 -58 L-8 -8", "M7 -58 L8 -8"]}
        boots={[[-9, 0], [8, 0]]}
      />
    </Sheet>
  );
}
