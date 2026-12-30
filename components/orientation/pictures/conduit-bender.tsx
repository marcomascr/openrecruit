import { DARK, LIGHT, Limb, Sheet, YELLOW, type PictureProps } from "./parts";

export default function ConduitBender({ alt }: PictureProps) {
  return (
    <Sheet alt={alt}>
      {/* Long pipe handle with a grip */}
      <Limb d="M158 142 L262 16" fill={LIGHT} width={11} />
      <Limb d="M224 62 L262 16" fill="#000" width={11} />
      {/* The pipe being bent: flat on the ground, then curving up around the shoe */}
      <Limb d="M300 219 H142 A78 78 0 0 1 66 158 L56 116" fill={LIGHT} width={9} cap="butt" />
      {/* The curved shoe */}
      <path d="M75 150 A68 68 0 0 0 142 207 H186 Q204 204 210 186 L190 178 Q184 186 172 186 H146 A46 46 0 0 1 98 143 Z" fill={YELLOW} />
      {/* Arms joining the shoe to the handle */}
      <path d="M96 150 L146 134 L166 150 L176 184 L158 186 L148 160 L104 168 Z" fill={YELLOW} />
      <path d="M140 132 L156 118 L176 136 L162 154 Z" fill={DARK} />
      {/* Foot step at the back, hook at the front */}
      <path d="M194 188 L200 170 H242 V180 H214 L208 192 Z" fill="#000" />
      <path d="M78 156 L50 162 L46 148 L56 146" fill="none" strokeWidth={8} />
      {/* Angle marks */}
      <path d="M92 176 l7 -5 M106 190 l5 -7 M124 199 l3 -8" strokeWidth={3} />
    </Sheet>
  );
}
