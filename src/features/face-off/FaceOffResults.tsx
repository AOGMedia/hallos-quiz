import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from "react";
import { Check, X } from "lucide-react";
import type { MatchQuestion } from "@/lib/api/lobby";
import Face, { Beams, type Player } from "./Face";
import { explain, formatSeconds, totalSeconds, type Log, type Side } from "./rounds";
import { buzz, sounds } from "./sounds";

interface FaceOffResultsProps {
  me: Player;
  them: Player;
  scores: [number, number];
  /** null until the server has settled it. */
  won: boolean | null;
  seconds: [number | null, number | null];
  leftEarly?: "me" | "them";
  questions: MatchQuestion[];
  log: Log;
  /** How many questions they have answered, shown while we wait for them. */
  theirCount: number;
  /** A tournament's knockout match: the winner goes on, the loser is out. */
  knockout?: boolean;
  actions: ReactNode;
  /** Shown under the scores once the result is settled (what the game gave: XP, missions). */
  extra?: ReactNode;
  /** A way to play against an AI player, when its rules decided the game. */
  mode?: string;
}

const COLOURS = ["#7c3aed", "#ff8c42", "#fff"];

const Confetti = () => {
  const bits = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => ({
        left: `${Math.random() * 100}vw`,
        background: COLOURS[i % 3],
        animationDelay: `${Math.random() * 0.5}s`,
        "--dx": `${Math.random() * 120 - 60}px`,
        "--r": `${Math.random() * 900 - 450}deg`,
      }) as CSSProperties),
    []
  );
  return <>{bits.map((style, i) => <i key={i} className="fo-bit" style={style} aria-hidden="true" />)}</>;
};

const Cell = ({ side, who, label }: { side?: Side; who: "you" | "opp"; label: string }) => (
  <span className="fo-cell">
    <span className={`fo-mark ${side?.correct ? who : ""}`}>
      {side?.correct !== undefined && (
        <>
          {side.correct ? <Check className="w-4 h-4" strokeWidth={3.5} aria-hidden="true" /> : <X className="w-4 h-4" strokeWidth={3} aria-hidden="true" />}
          <span className="sr-only">{label} {side.correct ? "right" : "wrong"}</span>
        </>
      )}
    </span>
    {side?.answer === null ? "Time up" : typeof side?.seconds === "number" ? formatSeconds(side.seconds) : ""}
  </span>
);

const FaceOffResults = ({ me, them, scores, won, seconds, leftEarly, questions: all, log, theirCount, knockout, actions, extra, mode }: FaceOffResultsProps) => {
  // Sudden death stops at the first question only one player gets right: the rest were never played.
  const sudden = mode === "sudden";
  const answered = (id: string) => log[id]?.mine?.correct !== undefined || log[id]?.theirs?.correct !== undefined;
  // The question only one of the two got right. Between people each plays at their own pace,
  // so it isn't always the last one answered.
  const decisive = all.findIndex((q) => {
    const { mine, theirs } = log[q.id] ?? {};
    return mine?.correct !== undefined && theirs?.correct !== undefined && mine.correct !== theirs.correct;
  });
  const upToMiss = decisive >= 0 ? all.slice(0, decisive + 1) : all.filter((q) => answered(q.id));
  const questions = sudden && won !== null && !leftEarly ? upToMiss : all;
  const ids = questions.map((q) => q.id);
  const total = questions.length;
  const times: [number | null, number | null] = [
    seconds[0] ?? totalSeconds(log, ids, "mine"),
    seconds[1] ?? totalSeconds(log, ids, "theirs"),
  ];
  const right = (who: "mine" | "theirs") => ids.filter((id) => log[id]?.[who]?.correct).length;
  const known = ids.every((id) => log[id]?.mine?.correct !== undefined && log[id]?.theirs?.correct !== undefined);
  // Tournaments settle a tie by who finished first, not by answering time, so those times would mislead.
  const byFinish = !!knockout && won !== null && !leftEarly && scores[0] === scores[1];
  // The rules of a way to play, rather than points or time, decided it.
  const byRule =
    won === null || leftEarly
      ? null
      : sudden
      ? won
        ? `${them.name} missed question ${total}. You stayed in.`
        : `You missed question ${total}. ${them.name} stayed in.`
      : mode === "boss" && scores[0] === scores[1] && !won
      ? "Same score. The boss wins every tie."
      : null;
  const why =
    byRule
      ? byRule
      : byFinish
      ? "Same score. The faster finish goes through."
      : won !== null
      ? explain({ name: them.name, won, scores, seconds: times, right: known ? [right("mine"), right("theirs")] : null, questions: total, leftEarly })
      : theirCount < total
      ? `${them.name} is on question ${theirCount + 1} of ${total}`
      : "Adding up the scores";

  const played = useRef(false);
  useEffect(() => {
    if (won === null || played.current) return;
    played.current = true;
    if (won) sounds.win();
    else sounds.lose();
    buzz(won ? [20, 60, 20, 60, 40] : 80);
  }, [won]);

  const textOf = (q: MatchQuestion, value?: string | null) =>
    value ? (q.options as unknown as Record<string, string>)[value] ?? value.toUpperCase() : null;

  return (
    <div className="fo">
      <Beams />
      {won && <Confetti />}
      <main className="fo-end">
        <div className="fo-bill">
          <div className={`l ${won === null ? "" : won ? "won" : "lost"}`}><Face {...me} side="you" /></div>
          <div className={`r ${won === null ? "" : won ? "lost" : "won"}`}><Face {...them} side="opp" /></div>
        </div>
        <div className="fo-sum">
          <div className="fo-score" role="img" aria-label={`You ${scores[0]}, ${them.name} ${scores[1]}`}>
            <b className="fo-num">{scores[0]}</b>
            <b className="fo-num">{scores[1]}</b>
          </div>
          <h1>{won === null ? `Waiting for ${them.name}` : won ? "You win" : `${them.name} wins`}</h1>
          <p className="fo-why" role="status">{why}</p>
          {knockout && won !== null && (
            <p className="fo-why">{won ? "You go through. If there is another round, we take you in when it starts." : "You're out of the tournament."}</p>
          )}
          {won !== null && !leftEarly && !byFinish && !byRule && times[0] !== null && times[1] !== null && (
            <div className={`fo-total ${scores[0] === scores[1] ? "key" : ""}`}>
              <b className="fo-num">{formatSeconds(times[0])}</b>
              <span>Total answering time</span>
              <b className="fo-num">{formatSeconds(times[1])}</b>
            </div>
          )}
          {won !== null && extra}
          <div className="fo-go">{actions}</div>

          {ids.some((id) => log[id]?.correctAnswer) && (
            <section className="fo-list" aria-label="Every question">
              <h2>Every question</h2>
              <div className="fo-row head"><span /><span>You</span><span>{them.name}</span></div>
              <ol>
                {questions.map((q) => {
                  const r = log[q.id] ?? {};
                  const wrong = [
                    r.mine?.correct === false && r.mine.answer && `You picked ${textOf(q, r.mine.answer)}`,
                    r.theirs?.correct === false && r.theirs.answer && `${them.name} picked ${textOf(q, r.theirs.answer)}`,
                  ].filter(Boolean) as string[];
                  return (
                    <li key={q.id} className="fo-row">
                      <div>
                        <p>{q.questionText}</p>
                        {r.correctAnswer && <small className="ans">{textOf(q, r.correctAnswer)}</small>}
                        {wrong.map((w) => <small key={w}>{w}</small>)}
                      </div>
                      <Cell side={r.mine} who="you" label="You" />
                      <Cell side={r.theirs} who="opp" label={them.name} />
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
        </div>
      </main>
    </div>
  );
};

export default FaceOffResults;
