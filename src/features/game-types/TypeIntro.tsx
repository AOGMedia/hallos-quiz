import { useClimb } from "@/features/climb/useClimb";
import { TypeMark } from "./marks";
import { TYPES, type TypeId } from "./model";
import "./types.css";

const FALLBACK: Record<TypeId, string[]> = {
  roulette: ["10 questions", "A surprise category every question"],
  speed: ["5 seconds a question", "Answer in 3 seconds for double speed points"],
  sudden: ["Miss one alone and you're out", "Gets harder every 5 questions"],
};

/**
 * Over the 3, 2, 1 before the first question: which type of game this is and
 * its rules, so nobody starts without knowing. It takes no time of its own:
 * the countdown runs underneath exactly as before.
 */
const TypeIntro = ({ type }: { type: TypeId }) => {
  const rules = useClimb().data?.play?.modes?.find((m) => m.id === type)?.rules ?? FALLBACK[type];
  return (
    <div className="gt-intro" data-type={type} role="note" aria-label={`${TYPES[type].name}. ${rules.join(". ")}`}>
      <div className="gt-intro-mark"><TypeMark type={type} size={64} /></div>
      <div className="gt-intro-txt">
        <b>{TYPES[type].name}</b>
        <ul>{rules.map((r, i) => <li key={r} style={{ animationDelay: `${450 + i * 140}ms` }}>{r}</li>)}</ul>
      </div>
    </div>
  );
};

export default TypeIntro;
