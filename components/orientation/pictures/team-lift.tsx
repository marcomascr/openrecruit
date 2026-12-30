import { DARK, Floor, LIGHT, Person, Sheet, YELLOW, type PictureProps } from "./parts";

const lifting = {
  scale: 1.22,
  arms: ["M-4 -98 L4 -72 L28 -56", "M6 -98 L16 -68 L32 -52"] as [string, string],
  legs: ["M-7 -58 L10 -38 L-10 -8", "M5 -58 L24 -36 L12 -8"] as [string, string],
  boots: [[-10, 0], [12, 0]] as [number, number][],
};

export default function TeamLift({ alt }: PictureProps) {
  return (
    <Sheet alt={alt}>
      <Floor y={216} />
      <Person x={70} y={214} skin={LIGHT} {...lifting} />
      <Person x={250} y={214} flip hat="#fff" skin={DARK} {...lifting} />
      <rect x={112} y={100} width={96} height={62} fill={YELLOW} />
      <path d="M112 118 H208 M160 100 V118" strokeWidth={3} />
      <path d="M150 150 V132 M144 138 L150 131 L156 138 M170 150 V132 M164 138 L170 131 L176 138" fill="none" strokeWidth={3} />
      {/* Hands under the edges */}
      <circle cx={111} cy={156} r={7} fill={LIGHT} strokeWidth={3.5} />
      <circle cx={209} cy={156} r={7} fill={DARK} strokeWidth={3.5} />
      <path d="M160 194 V176 M150 184 L160 174 L170 184" fill="none" strokeWidth={5} />
    </Sheet>
  );
}
