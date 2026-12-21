/** One coin; `d` staggers when it lands. */
const Coin = ({ x, y, d }: { x: number; y: number; d: number }) => (
  <g className="wal-coin" style={{ "--d": d } as React.CSSProperties}>
    <path d={`M${x - 46} ${y}v13c0 10 20 18 46 18s46-8 46-18V${y}z`} fill="#c98f12" />
    <ellipse cx={x} cy={y} rx="46" ry="18" fill="#ffc53d" />
    <ellipse cx={x} cy={y} rx="33" ry="12" fill="none" stroke="#c98f12" strokeWidth="3" />
  </g>
);

const Stack = ({ x, base, count, from }: { x: number; base: number; count: number; from: number }) => (
  <>{Array.from({ length: count }, (_, i) => <Coin key={i} x={x} y={base - i * 19} d={i + from} />)}</>
);

export const CoinStacks = () => (
  <svg viewBox="0 0 260 250" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <Stack x={56} base={222} count={2} from={0} />
    <Stack x={204} base={222} count={4} from={2} />
    <Stack x={130} base={232} count={7} from={3} />
  </svg>
);

export const CoinsDone = () => (
  <svg className="wal-doneart" viewBox="0 0 190 130" aria-hidden="true">
    <Stack x={80} base={98} count={3} from={0} />
    <path d="M128 14h50l-7 44h-50z" fill="#1fbf6b" />
    <path d="M136 36l9 9 17-19" fill="none" stroke="#03200f" strokeWidth="6" />
  </svg>
);

export const EmptyHistoryArt = () => (
  <svg className="art" viewBox="0 0 210 120" aria-hidden="true">
    <path d="M20 14h110l-10 90H20z" fill="#7c3aed" />
    <path d="M34 36h70M34 56h52M34 76h60" stroke="#b794ff" strokeWidth="7" />
    <ellipse cx="158" cy="92" rx="34" ry="13" fill="#1a2654" />
    <ellipse cx="158" cy="74" rx="34" ry="13" fill="none" stroke="#ffc53d" strokeWidth="4" strokeDasharray="8 7" />
  </svg>
);
