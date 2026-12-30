// Shapes shared by the pictures. To use a real photo, replace what a picture's file returns with an <img> that takes the same `alt`.

export const YELLOW = "#FFD21F";
export const LIGHT = "#D9D9D9";
export const DARK = "#7A7A7A";

export type PictureProps = { alt: string };

/** Every picture is drawn on this 320 by 240 sheet, with black outlines unless a shape says otherwise. */
export function Sheet({ alt, children }: PictureProps & { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 320 240" {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })} fill="#fff" stroke="#000" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" className="block h-auto w-full">
      {children}
    </svg>
  );
}

/** A thick outlined line, for arms, legs, handles and pipes. */
export function Limb({ d, fill = "#fff", width = 11, cap = "round" }: { d: string; fill?: string; width?: number; cap?: "round" | "butt" }) {
  return (
    <g fill="none" strokeLinecap={cap}>
      <path d={d} strokeWidth={width + 7} />
      <path d={d} stroke={fill} strokeWidth={width} />
    </g>
  );
}

type PersonProps = {
  /** Where the feet are. */
  x: number;
  y: number;
  scale?: number;
  /** Faces left. */
  flip?: boolean;
  hat?: string;
  skin?: string;
  shirt?: string;
  vest?: boolean;
  /** Paths for the arm behind the body and the one in front. Shoulders are at -11,-104 and 11,-104. */
  arms?: [back: string, front: string];
  /** Paths from the hips, at -7,-60 and 7,-60, down to the feet. */
  legs?: [string, string];
  /** Where each boot goes. */
  boots?: [number, number][];
  gloves?: boolean;
  earmuffs?: boolean;
};

const lastPoint = (d: string) => d.trim().split(/[\sA-Z,]+/).slice(-2).map(Number);

/** A worker about 160 units tall, facing right. */
export function Person({
  x,
  y,
  scale = 1,
  flip = false,
  hat = YELLOW,
  skin = "#fff",
  shirt = "#fff",
  vest = true,
  arms = ["M-11 -100 L-19 -76 L-17 -55", "M11 -100 L19 -76 L17 -55"],
  legs = ["M-7 -58 L-8 -8", "M7 -58 L8 -8"],
  boots = [[-8, 0], [8, 0]],
  gloves = false,
  earmuffs = false,
}: PersonProps) {
  const arm = (d: string) => {
    const [hx, hy] = lastPoint(d);
    return (
      <>
        <Limb d={d} fill={shirt} width={7} />
        <circle cx={hx} cy={hy} r={5.5} fill={gloves ? DARK : skin} strokeWidth={3} />
      </>
    );
  };
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`} strokeWidth={3.5}>
      {arm(arms[0])}
      {legs.map((d) => <Limb key={d} d={d} fill={DARK} width={9} />)}
      {boots.map(([bx, by]) => <path key={bx} d={`M${bx - 7} ${by} v-10 h9 q9 2 9 10 z`} fill="#000" />)}
      <path d="M-15 -104 Q-14 -111 -6 -111 H6 Q14 -111 15 -104 L14 -56 H-14 Z" fill={vest ? YELLOW : shirt} />
      {vest && <path d="M-7 -110 V-57 M7 -110 V-57 M-14 -74 H14" strokeWidth={3} />}
      <path d="M-4 -118 V-110 H5 V-118 Z" fill={skin} />
      <path d="M-13 -134 Q-13 -116 1 -116 Q14 -116 14 -134 Z" fill={skin} />
      {/* Safety glasses */}
      <path d="M2 -132 H15 V-126 Q9 -122 3 -126 Z" fill={LIGHT} strokeWidth={2.5} />
      <path d="M-13 -131 H2" strokeWidth={2.5} />
      <path d="M-15 -136 Q-15 -154 0 -154 Q14 -154 15 -136 H22 V-133 H-15 Z" fill={hat} />
      <path d="M0 -154 V-146" strokeWidth={3} />
      {earmuffs && <path d="M-3 -153 V-134" strokeWidth={4} />}
      {earmuffs && <rect x={-9} y={-136} width={11} height={16} rx={5} fill="#000" />}
      {arm(arms[1])}
    </g>
  );
}

/** A spool of wire seen from the front, `size` units across. */
export function Spool({ x, y, size = 50 }: { x: number; y: number; size?: number }) {
  const s = size / 50;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} strokeWidth={3.5 / s}>
      <rect x={-18} y={-40} width={36} height={32} fill={YELLOW} />
      <path d="M-18 -33 H18 M-18 -26 H18 M-18 -19 H18" strokeWidth={2 / s} />
      <rect x={-25} y={-48} width={50} height={9} rx={2} fill={LIGHT} />
      <rect x={-25} y={-9} width={50} height={9} rx={2} fill={LIGHT} />
    </g>
  );
}

export const Floor = ({ y = 214 }: { y?: number }) => <path d={`M12 ${y} H308`} />;
