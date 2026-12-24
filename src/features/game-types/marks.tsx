import { ModeMark } from "@/features/climb/art";
import { TYPES, type TypeId } from "./model";

/** A normal game: you and them, slanted plates crossing. */
export const NormalMark = ({ size = 56, off = false }: { size?: number; off?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true">
    <path d="M6 14h22l-6 28H0z" fill={off ? "#2d3b76" : "#7c3aed"} transform="translate(6 0)" />
    <path d="M28 14h22l-6 28H22z" fill={off ? "#3a4a8c" : "#ff8c42"} transform="translate(2 0)" />
    <path d="M27 10l4 0-6 36-4 0z" fill="#fff" />
  </svg>
);

/** The drawing for a type of game, or for a normal game when `type` is null. */
export const TypeMark = ({ type, size = 56, off = false }: { type: TypeId | null; size?: number; off?: boolean }) =>
  type ? <ModeMark mode={TYPES[type].name} size={size} off={off} /> : <NormalMark size={size} off={off} />;
