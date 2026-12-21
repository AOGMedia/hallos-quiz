import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import Face, { type Player } from "./Face";
import { letter } from "./rounds";
import { sounds } from "./sounds";

interface AnswersProps {
  options: { value: string; label: string }[];
  me: Player;
  them: Player;
  myPick?: string | null;
  theirPick?: string | null;
  /** The AI is making up its mind: its face hops between the answers. */
  choosing: boolean;
  revealed: boolean;
  correctAnswer?: string;
  disabled: boolean;
  locked: boolean;
  onPick: (value: string) => void;
}

const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The answers, with each player's face on what they picked. The faces float
 * over a gutter every answer always keeps free, so picking never moves a thing.
 */
const Answers = ({ options, me, them, myPick, theirPick, choosing, revealed, correctAnswer, disabled, locked, onPick }: AnswersProps) => {
  const box = useRef<HTMLDivElement>(null);
  const [hop, setHop] = useState(-1);
  const [spots, setSpots] = useState<{ x: number; y: number }[]>([]);

  // Where the faces sit on each answer. Measured again if the layout changes (a turned phone).
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () =>
      setSpots(
        Array.from(el.querySelectorAll<HTMLElement>(".fo-opt")).map((o) => ({
          x: o.offsetLeft + o.offsetWidth - 48,
          y: o.offsetTop + (o.offsetHeight - 38) / 2,
        }))
      );
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [options]);

  useEffect(() => {
    if (!choosing || calm()) return;
    const n = options.length;
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      // Always a different answer from the one it's on.
      setHop((at) => (at < 0 ? Math.floor(Math.random() * n) : (at + 1 + Math.floor(Math.random() * (n - 1))) % n));
      sounds.hop();
      timer = setTimeout(step, 480 + Math.random() * 320);
    };
    timer = setTimeout(step, 300);
    return () => clearTimeout(timer);
  }, [choosing, options.length]);

  const at = (value?: string | null) => options.findIndex((o) => o.value === value);
  const mine = at(myPick);
  const theirs = theirPick !== undefined ? at(theirPick) : choosing ? hop : -1;
  const shared = mine >= 0 && mine === theirs;

  // Alone, a face is centred; on the same answer, they stack.
  const token = (i: number, half: number): CSSProperties | undefined => {
    const s = spots[i];
    return s && { transform: `translate(${s.x}px, ${s.y + (shared ? half * 14 : 0)}px) scale(${shared ? 0.74 : 1})` };
  };
  const look = (value: string) => {
    if (!revealed || !correctAnswer) return value === myPick ? "mine" : "";
    if (value === correctAnswer) return "right";
    return value === myPick || value === theirPick ? "miss" : "dim";
  };
  const heard = (value: string) =>
    [
      value === myPick && "your pick",
      value === theirPick && `${them.name}'s pick`,
      revealed && value === correctAnswer && "the right answer",
    ].filter(Boolean).join(", ");

  return (
    <div ref={box} className={`fo-opts ${locked ? "locked" : ""}`}>
      {options.map((o, i) => (
        <button
          key={o.value}
          type="button"
          className={`fo-opt ${look(o.value)}`}
          style={{ "--i": i } as CSSProperties}
          disabled={disabled}
          onClick={() => onPick(o.value)}
        >
          <em aria-hidden="true">{letter(o.value)}</em>
          <span>{o.label}</span>
          {heard(o.value) && <span className="sr-only">{heard(o.value)}</span>}
        </button>
      ))}
      {/* Only there once it has a place to be, so a face pops up on an answer instead of sliding in from a corner. */}
      {mine >= 0 && (
        <div className="fo-tok you land" style={token(mine, -1)} aria-hidden="true">
          <Face {...me} side="you" />
        </div>
      )}
      {theirs >= 0 && (
        <div className={`fo-tok opp ${theirPick ? "land" : ""}`} style={token(theirs, 1)} aria-hidden="true">
          <Face {...them} side="opp" />
        </div>
      )}
    </div>
  );
};

export default Answers;
