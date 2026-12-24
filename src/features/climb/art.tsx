/* The climb's own drawings, in the quiz's flat, slanted style and brand colours.
   No stock icons: each mark is drawn for what it stands for. */
import type { CSSProperties, ReactNode } from "react";

const P = "#7c3aed", P2 = "#5b21b6", P3 = "#3b1580", O = "#ff8c42", G = "#ffc53d", INK = "#1c0d02", K = "#1a2654", K2 = "#2d3b76";

export const Chest = ({ size = 64, state = "" }: { size?: number; state?: "" | "shut" | "ready" | "shake" }) => (
  <svg className={`cx-chest ${state}`} width={size} height={size * 0.875} viewBox="0 0 64 56" aria-hidden="true">
    <path d="M6 24h52v26a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4z" fill={P2} />
    <path d="M6 24h52v8H6z" fill={P3} />
    <path d="M10 6h44a4 4 0 0 1 4 4v14H6V10a4 4 0 0 1 4-4z" fill={P} />
    <path d="M28 4h8v50h-8z" fill={G} />
    <path d="M6 22h52v5H6z" fill={G} />
    <rect x="26" y="20" width="12" height="13" rx="2" fill={O} />
    <circle cx="32" cy="26.5" r="2.2" fill={INK} />
  </svg>
);

export const Flame = ({ size = 40, lit = true }: { size?: number; lit?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
    <path d="M20 2c2 7 11 11 11 22a11 11 0 0 1-22 0c0-6 3-9 5-12 0 4 2 6 4 6-1-6 0-11 2-16z" fill={lit ? O : K2} />
    <path d="M20 20c1 3 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 3-6 0 2 1 3 2 3 0-3-1-5 0-7z" fill={lit ? G : "#3a4a8c"} />
  </svg>
);

export const Shield = ({ size = 28, dim = false }: { size?: number; dim?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
    <path d="M14 2l10 4v7c0 7-4 11-10 13C8 24 4 20 4 13V6z" fill={dim ? K2 : P} />
    <path d="M14 2l10 4v7c0 7-4 11-10 13z" fill={dim ? K : P2} />
  </svg>
);

/** A six-sided medal. Holds a letter, a number or a small mark. */
export const Hex = ({ size = 56, fill = G, ink = INK, children, dim = false }: { size?: number; fill?: string; ink?: string; children?: ReactNode; dim?: boolean }) => (
  <span className="cx-hex" style={{ width: size, height: size, background: dim ? K : fill, color: dim ? "#56649c" : ink, fontSize: size * 0.4 } as CSSProperties}>{children}</span>
);

const W = "#ffffff";

export const Crown = ({ size = 40, tone = G }: { size?: number; tone?: string }) => (
  <svg width={size} height={size * 0.8} viewBox="0 0 40 32" aria-hidden="true">
    <path d="M3 8l9 8 8-14 8 14 9-8-4 20H7z" fill={tone} />
    <path d="M7 24h26v5H7z" fill={tone === G ? O : INK} opacity=".9" />
  </svg>
);

export const Padlock = ({ size = 16, tone = "#a9b4dc" }: { size?: number; tone?: string }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
    <path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2" fill="none" stroke={tone} strokeWidth="2" />
    <rect x="2.5" y="7" width="11" height="8" rx="1.5" fill={tone} />
  </svg>
);

/** The mark for each new way to play (they come in the next update). */
export const ModeMark = ({ mode, size = 56, off = false }: { mode: string; size?: number; off?: boolean }) => {
  const a = off ? K2 : P, b = off ? "#3a4a8c" : O, c = off ? "#3a4a8c" : G;
  if (mode === "Category roulette") return (
    <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true">
      {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M28 28 L${28 + 24 * Math.cos((i * Math.PI) / 3)} ${28 + 24 * Math.sin((i * Math.PI) / 3)} A24 24 0 0 1 ${28 + 24 * Math.cos(((i + 1) * Math.PI) / 3)} ${28 + 24 * Math.sin(((i + 1) * Math.PI) / 3)}Z`} fill={[a, b, c][i % 3]} />)}
      <circle cx="28" cy="28" r="6" fill={W} /><path d="M28 0l5 9h-10z" fill={W} />
    </svg>
  );
  if (mode === "Survival ladder") return (
    <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M${4 + i * 13} ${48 - i * 11}h11l-3 ${8 + i * 11}h-11z`} fill={i === 3 ? c : i % 2 ? b : a} transform="skewX(-10)" />)}
    </svg>
  );
  if (mode === "Speed round") return (
    <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true">
      <circle cx="30" cy="31" r="21" fill={a} /><path d="M30 31V14A17 17 0 0 1 46 26z" fill={c} />
      <rect x="25" y="3" width="10" height="6" rx="2" fill={b} />
      {[0, 1, 2].map((i) => <rect key={i} x="0" y={22 + i * 8} width={10 - i * 3} height="4" fill={b} />)}
    </svg>
  );
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true">
      <path d="M28 50S6 37 6 20a11 11 0 0 1 22-3 11 11 0 0 1 22 3c0 17-22 30-22 30z" fill={a} />
      <path d="M31 14l-6 14h7l-5 14 12-18h-7l5-10z" fill={c} />
    </svg>
  );
};

/** A small picture of each game board. */
export const MiniBoard = ({ name, w = 120, h = 72, shade = 0 }: { name: string; w?: number; h?: number; shade?: number }) => (
  <svg width={w} height={h} viewBox="0 0 120 72" aria-hidden="true" preserveAspectRatio="xMidYMid slice" style={{ display: "block", borderRadius: 8 }}>
    <rect width="120" height="72" fill={name === "Classic" ? "#0a1230" : "#0d1533"} />
    {name === "Night city" && [[0, 30, 14], [16, 22, 10], [28, 40, 18], [48, 28, 12], [62, 46, 16], [80, 26, 12], [94, 38, 20], [114, 20, 6]].map(([x, hh, ww], i) => <rect key={i} x={x} y={72 - hh} width={ww} height={hh} fill={i % 2 ? K : "#202c5c"} />)}
    {name === "Night city" && [[32, 40], [66, 34], [70, 46], [98, 42]].map(([x, y], i) => <rect key={`w${i}`} x={x} y={y} width="3" height="4" fill={G} />)}
    {name === "Stadium" && <><path d="M0 72Q60 6 120 72Z" fill={K} /><path d="M0 72Q60 32 120 72Z" fill="#202c5c" />{[14, 40, 74, 100].map((x) => <rect key={x} x={x} y="6" width="6" height="4" fill={W} opacity=".85" />)}</>}
    {name === "Elite hall" && <><rect y="50" width="120" height="22" fill="#202c5c" />{[8, 34, 60, 86, 112].map((x) => <rect key={x} x={x - 3} y="10" width="6" height="40" fill={K} />)}<path d="M0 50h120" stroke={O} strokeWidth="3" /><path d="M40 0h40l-6 8H46z" fill={O} /></>}
    {name === "Classic" && <><path d="M4 0 18 72 10 72Z" fill="#78aaff" opacity=".07" /><path d="M116 0 102 72 110 72Z" fill="#78aaff" opacity=".07" /></>}
    {shade > 0 && <rect width="120" height="72" fill="#080e24" opacity={shade} />}
  </svg>
);

export const SoundBars = ({ tone = O }: { tone?: string }) => (
  <svg width="54" height="34" viewBox="0 0 54 34" aria-hidden="true">
    {[10, 22, 30, 16, 26, 12, 20].map((h, i) => <rect key={i} x={i * 8} y={(34 - h) / 2} width="5" height={h} rx="2" fill={i % 2 ? G : tone} />)}
  </svg>
);
