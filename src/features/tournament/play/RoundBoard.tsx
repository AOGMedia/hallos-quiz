import { useEffect, useMemo, useRef, type CSSProperties } from "react";
import Face, { type Player } from "@/features/face-off/Face";
import { buzz, sounds } from "@/features/face-off/sounds";
import { FORMAT_LABELS } from "@/lib/api/tournament";
import { KindArt } from "../art";
import type { StoredRound } from "./stored";
import type { useRound } from "./useRound";

/** The server's points for a right answer, and its bonus for a quick one. */
const POINTS: Record<string, number> = { easy: 5, medium: 8, hard: 12 };
const FAST = 3;

interface RoundBoardProps {
  game: ReturnType<typeof useRound>;
  round: StoredRound;
  totalRounds?: number | null;
  me: Player;
  /** How the last round went, shown until the first answer. */
  before?: string;
  onLeave: () => void;
}

const RoundBoard = ({ game, round, totalRounds, me, before, onLeave }: RoundBoardProps) => {
  const { questions, index, pick, answered, marks, score, left, limit, answer } = game;
  const question = game.question!;
  const mark = answered ? marks[question.id] : undefined;
  const hot = !answered && left <= 3;
  const options = useMemo(() => Object.entries(question.options), [question]);

  const choose = (value: string) => {
    if (answered) return;
    sounds.tap();
    buzz(12);
    answer(value);
  };
  const chooseRef = useRef(choose);
  chooseRef.current = choose;
  // A to D on a keyboard.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || document.querySelector("[role=dialog]")) return;
      const value = e.key.toLowerCase();
      if (options.some(([v]) => v === value)) chooseRef.current(value);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [options]);

  useEffect(() => {
    if (hot && left > 0) sounds.tick();
  }, [hot, left]);
  const correct = mark?.correct;
  useEffect(() => {
    if (correct === undefined) return;
    if (correct) sounds.right();
    else sounds.wrong();
    buzz(correct ? [15, 40, 15] : 60);
  }, [correct]);

  const look = (value: string) => {
    if (!mark) return value === pick ? "mine" : "";
    return value === mark.answer ? "ok" : value === pick ? "miss" : "dim";
  };
  const base = POINTS[question.difficulty ?? ""];
  const says = !answered ? (index === 0 && before) || ""
    : !mark ? (pick === null ? "Out of time" : "Checking")
    : mark.correct ? `+${mark.points}${base && mark.points >= base + FAST ? ", nice and fast" : ""}`
    : pick === null ? "Out of time" : "Not this one";

  return (
    <main className="lb tr tr-full tr-play">
      {game.offline && <p className="tr-offline" role="status">Reconnecting. Your answers are saved.</p>}
      <header>
        <div className="you">
          <span className="f"><Face {...me} side="you" /></span>
          <p>You<b key={score} className="lb-num">{score}</b></p>
        </div>
        <div className="round">
          <KindArt kind={round.format} chalk />
          <p><span className="lb-cut">Round {round.roundNumber}{totalRounds ? ` of ${totalRounds}` : ""}</span></p>
        </div>
      </header>
      <div className="mid">
        <div className="trk" role="img" aria-label={`${FORMAT_LABELS[round.format]}, question ${index + 1} of ${questions.length}`}>
          {questions.map((q, i) => (
            <i key={q.id} className={i === index && !mark ? "now" : marks[q.id] ? (marks[q.id].correct ? "y" : "x") : i < index ? "was" : ""} />
          ))}
        </div>
        <h1 className={question.questionText.length > 90 ? "long" : ""}>{question.questionText}</h1>
        <div className={`clock ${hot ? "hot" : ""}`} role="timer" aria-label={`${left} seconds left`}>
          <div><i key={question.id} style={{ animationDuration: `${limit}s`, animationPlayState: answered ? "paused" : "running" }} /></div>
          <b className="lb-num">{left}</b>
        </div>
        <div className="opts">
          {options.map(([value, label], i) => (
            <button key={`${question.id}${value}`} type="button" className={look(value)} style={{ "--i": i } as CSSProperties} disabled={answered} onClick={() => choose(value)}>
              <em aria-hidden="true">{value.toUpperCase()}</em>
              <span>{label}</span>
            </button>
          ))}
        </div>
        <p className="say" role="status">{says}</p>
        <button type="button" className="quit" onClick={onLeave}>Leave the tournament</button>
      </div>
    </main>
  );
};

export default RoundBoard;
