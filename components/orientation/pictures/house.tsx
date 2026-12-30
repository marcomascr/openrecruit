import { Floor, LIGHT, Limb, Sheet, YELLOW, type PictureProps } from "./parts";

const studs = [58, 84, 110, 212, 238, 262];

export default function House({ alt }: PictureProps) {
  return (
    <Sheet alt={alt}>
      <rect x={34} y={206} width={252} height={10} fill={LIGHT} />
      {studs.map((x) => <Limb key={x} d={`M${x} 124 V200`} fill={YELLOW} width={6} cap="butt" />)}
      {/* Doorway */}
      <Limb d="M136 124 V202" fill={YELLOW} width={6} cap="butt" />
      <Limb d="M184 124 V202" fill={YELLOW} width={6} cap="butt" />
      <Limb d="M136 144 H184" fill={YELLOW} width={6} cap="butt" />
      {/* Window opening */}
      <Limb d="M212 148 H262" fill={YELLOW} width={6} cap="butt" />
      <Limb d="M212 178 H262" fill={YELLOW} width={6} cap="butt" />
      <path d="M220 152 H254 V174 H220 Z" stroke="none" />
      <Limb d="M50 202 H270" fill={YELLOW} width={7} cap="butt" />
      <Limb d="M50 120 H270" fill={YELLOW} width={7} cap="butt" />
      {/* Roof frame */}
      <Limb d="M108 114 L132 72 M212 114 L188 72 M160 114 V44" fill={YELLOW} width={6} cap="butt" />
      <Limb d="M160 38 L36 118" fill={YELLOW} width={9} />
      <Limb d="M160 38 L284 118" fill={YELLOW} width={9} />
      <Floor y={218} />
    </Sheet>
  );
}
