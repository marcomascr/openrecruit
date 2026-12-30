import { DARK, Floor, LIGHT, Sheet, YELLOW, type PictureProps } from "./parts";

const rays = [-160, -135, -110, -90, -70, -45, -20];

export default function EarlyStart({ alt }: PictureProps) {
  return (
    <Sheet alt={alt}>
      {/* The sun on the horizon */}
      <path d="M190 150 A52 52 0 0 1 294 150 Z" fill={YELLOW} />
      {rays.map((a) => <path key={a} d="M62 0 H78" transform={`translate(242 150) rotate(${a})`} />)}
      <path d="M12 150 H308" />
      {/* Ladder on the roof rack */}
      <path d="M44 88 H196 M44 98 H196 M60 88 V98 M80 88 V98 M100 88 V98 M120 88 V98 M140 88 V98 M160 88 V98 M180 88 V98" fill="none" />
      <path d="M64 98 V108 M166 98 V108" />
      {/* Van */}
      <path d="M30 196 V116 Q30 108 38 108 H186 Q194 108 199 115 L222 148 L250 156 Q258 158 258 166 V196 Z" />
      <path d="M168 120 H186 L206 148 H168 Z" fill={LIGHT} />
      <path d="M30 172 H258" strokeWidth={3} />
      <path d="M98 108 V196 M158 108 V196" strokeWidth={3} />
      <path d="M146 150 H152 M168 158 H176" />
      <rect x={246} y={164} width={12} height={12} fill={YELLOW} strokeWidth={3} />
      {[76, 212].map((x) => (
        <g key={x}>
          <circle cx={x} cy={196} r={20} fill="#000" />
          <circle cx={x} cy={196} r={8} fill={DARK} stroke="#fff" strokeWidth={3} />
        </g>
      ))}
      <Floor y={217} />
    </Sheet>
  );
}
