import { useEffect, useMemo, useRef, useState } from "react";
import { Flag, Volume2, VolumeX } from "lucide-react";
import { soundEngine } from "@/lib/soundEngine";
import Answers from "./Answers";
import { Beams, type Player } from "./Face";
import PlayerSide from "./PlayerSide";
import { commentary, formatSeconds } from "./rounds";
import { buzz, sounds } from "./sounds";
import type { useFaceOff } from "./useFaceOff";

interface FaceOffBoardProps {
  game: ReturnType<typeof useFaceOff>;
  me: Player;
  them: Player;
  isAI: boolean;
  onForfeit: () => void;
}

/** "+8" travelling from the right answer to the score it adds to. */
function fly(points: number | undefined, to: HTMLElement | null) {
  const from = document.querySelector(".fo-opt.right");
  if (!points || !from || !to || typeof from.animate !== "function") return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const x = a.left + a.width / 2;
  const el = document.createElement("div");
  el.className = "fo-fly";
  el.setAttribute("aria-hidden", "true");
  el.textContent = `+${points}`;
  to.closest(".fo")?.append(el);
  el.animate(
    [
      { transform: `translate(${x}px, ${a.top}px) scale(.6)`, opacity: 0 },
      { transform: `translate(${x}px, ${a.top - 34}px) scale(1.25)`, opacity: 1, offset: 0.3 },
      { transform: `translate(${b.left}px, ${b.top}px) scale(.8)`, opacity: 1 },
    ],
    { duration: 700, easing: "cubic-bezier(.5,0,.3,1)" }
  ).onfinish = () => el.remove();
}

const FaceOffBoard = ({ game, me, them, isAI, onForfeit }: FaceOffBoardProps) => {
  const { question, questions, index, total, log, round, answered, revealed, locked, theirTurn, timeLeft, answer, inTurns } = game;
  const [muted, setMuted] = useState(soundEngine.muted);
  const myNum = useRef<HTMLSpanElement>(null);
  const theirNum = useRef<HTMLSpanElement>(null);

  const options = useMemo(
    () => Object.entries(question.options).map(([value, label]) => ({ value, label: String(label) })),
    [question]
  );
  const rounds = questions.slice(0, index + 1).map((q) => log[q.id] ?? {});
  const says = commentary({ name: them.name, inTurns, locked, answered, revealed, rounds });
  const hot = !answered && !locked && timeLeft <= 3;
  const mine = round?.mine;
  const theirs = round?.theirs;

  const pick = (value: string) => {
    if (answered || locked) return;
    sounds.tap();
    buzz(12);
    answer(value);
  };
  const pickRef = useRef(pick);
  pickRef.current = pick;

  // A to D on a keyboard.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const value = e.key.toLowerCase();
      if (options.some((o) => o.value === value)) pickRef.current(value);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [options]);

  useEffect(() => {
    if (hot && timeLeft > 0) sounds.tick();
  }, [hot, timeLeft]);

  const theyPicked = inTurns && answered && !!theirs?.answer;
  useEffect(() => {
    if (theyPicked) sounds.land();
  }, [theyPicked]);

  useEffect(() => {
    if (!revealed) return;
    if (mine?.correct) sounds.right();
    else sounds.wrong();
    buzz(mine?.correct ? [15, 40, 15] : 60);
    fly(mine?.points, myNum.current);
    if (inTurns) fly(theirs?.points, theirNum.current);
  }, [revealed]); // eslint-disable-line react-hooks/exhaustive-deps

  const flash = (correct?: boolean) => (revealed && correct !== undefined ? (correct ? "good" : "bad") : undefined);
  const mark = (correct: boolean | undefined, on: string) => (correct === undefined ? "" : correct ? on : "x");
  const mySecs = revealed ? mine?.seconds : undefined;
  const theirSecs = revealed ? theirs?.seconds : undefined;
  const faster = typeof mySecs === "number" && typeof theirSecs === "number" ? Math.sign(theirSecs - mySecs) : 0;

  return (
    <div className="fo">
      <Beams />
      {game.offline && <div className="fo-offline" role="status">Reconnecting. Your answers are saved.</div>}
      <main className="fo-play">
        <PlayerSide ref={myNum} side="you" {...me} score={game.myScore} waiting={theirTurn} result={flash(mine?.correct)} />
        <PlayerSide
          ref={theirNum}
          side="opp"
          {...them}
          isAI={isAI}
          score={game.theirScore}
          waiting={inTurns && !theirTurn && !answered}
          result={inTurns ? flash(theirs?.correct) : undefined}
        />

        <div className="fo-mid">
          {/* One pair of marks per question: mine above, theirs below. This question's fill in when its answer shows. */}
          <ol className="fo-track" aria-hidden="true">
            {questions.map((q, i) => {
              const shown = i !== index || revealed;
              return (
                <li key={q.id} className={i === index ? "now" : ""}>
                  <i className={mark(shown ? log[q.id]?.mine?.correct : undefined, "r1")} />
                  <i className={mark(shown || !inTurns ? log[q.id]?.theirs?.correct : undefined, "r2")} />
                </li>
              );
            })}
          </ol>

          <div className="fo-q">
            <div className="fo-meta">
              <span>Question {index + 1} of {total}</span>
              {question.difficulty && <span className="capitalize">{question.difficulty}</span>}
            </div>
            <h1 className={question.questionText.length > 90 ? "long" : ""}>{question.questionText}</h1>
          </div>

          {game.aiChoosing ? (
            // The AI's turn: its own short clock, in its colour, so the wait always has an end in sight.
            <div className="fo-clock opp" role="timer" aria-label={`${them.name} has ${game.theirLeft} seconds left`}>
              <div>
                <i key={`${question.id}-ai`} className="run" />
              </div>
              <b className="fo-num">{game.theirLeft}</b>
            </div>
          ) : (
            <div className={`fo-clock ${hot ? "hot" : ""}`} role="timer" aria-label={`${timeLeft} seconds left`}>
              <div>
                <i key={`${question.id}-${locked}`} className={locked ? "" : "run"} style={{ animationPlayState: answered ? "paused" : "running" }} />
              </div>
              <b className="fo-num">{timeLeft}</b>
            </div>
          )}

          <Answers
            key={question.id}
            options={options}
            me={me}
            them={them}
            myPick={answered ? mine?.answer : undefined}
            theirPick={(inTurns && answered) || revealed ? theirs?.answer : undefined}
            choosing={theirTurn && answered}
            revealed={revealed}
            correctAnswer={round?.correctAnswer}
            disabled={answered || locked}
            locked={locked}
            onPick={pick}
          />

          <p className="fo-say" role="status"><span key={says}>{says}</span></p>
          <div className="fo-times">
            {typeof mySecs === "number" && <b className={`you ${faster > 0 ? "fast" : ""}`}>You {formatSeconds(mySecs)}</b>}
            {typeof theirSecs === "number" ? (
              <b className={`opp ${faster < 0 ? "fast" : ""}`}><span className="fo-name">{them.name}</span>&nbsp;{formatSeconds(theirSecs)}</b>
            ) : (
              revealed && !inTurns && !theirs && <b className="opp"><span className="fo-name">{them.name} is still choosing</span></b>
            )}
          </div>

          <div className="fo-foot">
            <button
              type="button"
              onClick={() => {
                soundEngine.muted = !muted;
                setMuted(!muted);
              }}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              {muted ? "Sound off" : "Sound on"}
            </button>
            <button type="button" onClick={onForfeit}>
              <Flag className="w-4 h-4" />
              Forfeit match
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default FaceOffBoard;
