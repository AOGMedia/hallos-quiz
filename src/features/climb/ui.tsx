import { useEffect, useState, type CSSProperties } from "react";

/** A skewed segment bar, like the live-match progress. */
export const Seg = ({ n, of, tone }: { n: number; of: number; tone?: string }) => (
  <div className="cx-seg" style={tone ? ({ "--seg": tone } as CSSProperties) : undefined} aria-hidden="true">
    {Array.from({ length: of }, (_, i) => <i key={i} className={i < n ? "on" : ""} />)}
  </div>
);

/** A filling bar that animates from where it was. */
export const Fill = ({ v, from, tone }: { v: number; from?: number; tone?: string }) => {
  const [now, setNow] = useState(from ?? v);
  useEffect(() => {
    const t = window.setTimeout(() => setNow(v), from === undefined ? 0 : 350);
    return () => window.clearTimeout(t);
  }, [v, from]);
  return (
    <div className="cx-fill" style={tone ? ({ "--fill": tone } as CSSProperties) : undefined} aria-hidden="true">
      <i style={{ transform: `scaleX(${Math.max(0, Math.min(1, now))})` }} />
    </div>
  );
};

/** A number that counts up once when it appears. */
export const CountUp = ({ to, ms = 900 }: { to: number; ms?: number }) => {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(to); return; }
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      setN(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return <>{n}</>;
};
