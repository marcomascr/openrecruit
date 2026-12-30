import { DARK, Floor, LIGHT, Limb, Person, Sheet, YELLOW, type PictureProps } from "./parts";

export default function CleanUp({ alt }: PictureProps) {
  return (
    <Sheet alt={alt}>
      <Floor y={216} />
      {/* Trash bin */}
      <path d="M232 128 H300 L292 214 H240 Z" fill={LIGHT} />
      <rect x={226} y={118} width={80} height={12} rx={3} fill={DARK} />
      <path d="M252 142 L255 202 M280 142 L277 202" strokeWidth={3} />
      {/* Scrap */}
      <path d="M178 214 L186 200 L196 206 L204 194 L212 208 L220 214 Z" fill={YELLOW} />
      <path d="M188 192 q8 -12 14 -2 M206 190 l10 -6" fill="none" strokeWidth={3} />
      <Person
        x={76}
        y={214}
        scale={1.22}
        shirt={LIGHT}
        arms={["M-6 -100 L10 -78 L26 -88", "M8 -100 L14 -70 L36 -62"]}
        legs={["M-7 -58 L-12 -34 L-20 -8", "M7 -58 L14 -34 L14 -8"]}
        boots={[[-20, 0], [14, 0]]}
      />
      {/* Broom, drawn in front so both hands sit on the handle */}
      <Limb d="M94 82 L146 186" fill={YELLOW} width={4} />
      <path d="M134 190 L162 180 L180 213 H132 Z" fill={LIGHT} />
      <path d="M143 194 L144 212 M150 191 L156 212 M157 189 L168 212" strokeWidth={2.5} />
      <path d="M130 184 L160 173 L164 183 L134 194 Z" fill="#000" />
      <circle cx={107} cy={107} r={7} strokeWidth={3.5} />
      <circle cx={120} cy={138} r={7} strokeWidth={3.5} />
    </Sheet>
  );
}
