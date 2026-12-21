import type { ReactNode } from "react";
import type { TournamentFormat } from "@/lib/api/tournament";

const Pawn = ({ x, y, s, fill }: { x: number; y: number; s: number; fill: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
    <circle cy="-34" r="13" />
    <path d="M-10 -20h20l9 40h-38z" />
  </g>
);

const PICTURES: Record<TournamentFormat, ReactNode> = {
  knockout: (
    <>
      <path d="M14 84h46v34H14M60 101h42V75" fill="none" stroke="#b794ff" strokeWidth="9" />
      <path d="M14 32h46v34H14M60 49h42v26h34" fill="none" stroke="#fff" strokeWidth="9" />
      <circle cx="158" cy="75" r="24" fill="#ffc53d" />
    </>
  ),
  classic: (
    <>
      <path d="M22 138V84h46v54zM132 138v-40h46v40z" fill="#8ea2f5" />
      <path d="M72 138V44h56v94z" fill="#fff" />
      <circle cx="100" cy="24" r="14" fill="#ffc53d" />
    </>
  ),
  speed_run: (
    <>
      <path d="M30 24h92l-9 24H21zM14 106h70l-9 24H5z" fill="#7d3209" />
      <path d="M22 64h140l22 13-32 13H13z" fill="#fff" />
    </>
  ),
  battle_royale: (
    <>
      <Pawn x={28} y={120} s={0.8} fill="#c98f12" />
      <Pawn x={62} y={112} s={0.8} fill="#c98f12" />
      <Pawn x={140} y={112} s={0.8} fill="#c98f12" />
      <Pawn x={174} y={120} s={0.8} fill="#c98f12" />
      <Pawn x={101} y={106} s={1.75} fill="#2a1a63" />
    </>
  ),
};

/** A kind of tournament as a picture, on its own colour. */
export const KindArt = ({ kind, chalk }: { kind: TournamentFormat; chalk?: boolean }) => (
  <span className={`tr-kind ${kind} ${chalk ? "chalk" : ""}`} aria-hidden="true">
    <svg viewBox="0 0 200 150">{PICTURES[kind]}</svg>
  </span>
);

export const Cup = () => (
  <svg viewBox="0 0 260 300" aria-hidden="true">
    <path d="M58 56H18c0 62 22 88 62 94M202 56h40c0 62-22 88-62 94" fill="none" stroke="#c98f12" strokeWidth="17" />
    <path d="M50 26h160v64c0 62-32 98-80 98s-80-36-80-98z" fill="#ffc53d" />
    <path d="M150 26h60v64c0 62-32 98-80 98 26-20 30-74 20-162z" fill="#e0a21c" />
    <path d="M42 16h176v22H42z" fill="#ffe09a" />
    <path d="M116 186h28v42h-28z" fill="#c98f12" />
    <path d="M84 226h92v26H84z" fill="#ffc53d" />
    <path d="M62 252h136v48H62z" fill="#2a1a63" />
    <path d="M130 252h68v48h-68z" fill="#1d1149" />
  </svg>
);

/** A podium with nobody on it and the outline of a cup. */
export const EmptyPodium = () => (
  <svg className="art" viewBox="0 0 210 120" aria-hidden="true">
    <path d="M20 112h52V70H20zM138 112h52V82h-52z" fill="#1a2654" />
    <path d="M78 112h54V48H78z" fill="#7c3aed" />
    <path d="M84 8h42v14c0 12-8 20-21 20S84 34 84 22z" fill="none" stroke="#ffc53d" strokeWidth="4" strokeDasharray="7 6" />
  </svg>
);
