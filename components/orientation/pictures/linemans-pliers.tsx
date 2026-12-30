import { DARK, LIGHT, Limb, Sheet, YELLOW, type PictureProps } from "./parts";

export default function LinemansPliers({ alt }: PictureProps) {
  return (
    <Sheet alt={alt}>
      <g transform="translate(152 112) rotate(48)">
        {/* Metal necks, then the dipped grips */}
        <Limb d="M-9 -22 Q-20 -10 -26 8" fill={LIGHT} width={15} />
        <Limb d="M9 -22 Q20 -10 26 8" fill={LIGHT} width={15} />
        <Limb d="M-24 4 C-38 34 -36 74 -24 122" fill={YELLOW} width={17} />
        <Limb d="M24 4 C38 34 36 74 24 122" fill={YELLOW} width={17} />
        {/* Broad, square nose */}
        <path d="M0 -100 H-20 Q-24 -99 -25 -92 L-33 -52 Q-36 -30 -18 -14 L0 -8 Z" fill={LIGHT} />
        <path d="M0 -100 H20 Q24 -99 25 -92 L33 -52 Q36 -30 18 -14 L0 -8 Z" fill={LIGHT} />
        <path d="M-8 -94 H8 M-8 -88 H8 M-8 -82 H8 M-8 -76 H8" strokeWidth={2.5} />
        {/* Cutting edge beside the joint */}
        <path d="M0 -70 L-10 -56 L0 -44 L10 -56 Z" fill="#fff" />
        <path d="M0 -70 V-44" strokeWidth={3} />
        <circle cy={-28} r={11} fill={DARK} />
        <circle cy={-28} r={3} fill="#000" />
      </g>
    </Sheet>
  );
}
