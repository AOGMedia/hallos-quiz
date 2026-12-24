import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { sounds } from "@/features/face-off/sounds";
import type { useFaceOff } from "@/features/face-off/useFaceOff";
import { TypeMark } from "./marks";
import { SPEED_BONUS_S, TYPES, type TypeId } from "./model";
import "./types.css";

type Game = ReturnType<typeof useFaceOff>;

/**
 * What a special type of game adds to the game screen. It only reads the
 * game: answers, the clock, scoring and the end are the game's own and stay
 * exactly as they are. Shown above the question, as one strip.
 */
const TypeLayer = ({ type, game, theirName }: { type: TypeId; game: Game; theirName: string }) => (
  <div className="gt-strip" data-type={type}>
    <span className="gt-strip-name"><TypeMark type={type} size={22} /> {TYPES[type].name}</span>
    {type === "roulette" && <Reel game={game} />}
    {type === "speed" && <Bonus game={game} />}
    {type === "sudden" && <Standing game={game} theirName={theirName} />}
  </div>
);

/** Category roulette: the category rolls past and lands, every question. */
const Reel = ({ game }: { game: Game }) => {
  const { question, questions } = game;
  const names = useMemo(() => [...new Set(questions.map((q) => q.category).filter(Boolean) as string[])], [questions]);
  const now = question.category ?? "";
  // Two others roll past before it lands, so each new category feels drawn, not printed.
  const roll = useMemo(() => {
    const others = names.filter((n) => n !== now);
    const at = questions.findIndex((q) => q.id === question.id);
    return [others[at % Math.max(1, others.length)], others[(at + 1) % Math.max(1, others.length)]].filter(Boolean) as string[];
  }, [names, now, questions, question.id]);
  useEffect(() => {
    const t = window.setTimeout(() => sounds.hop(), 520);
    return () => clearTimeout(t);
  }, [question.id]);
  if (!now) return null;
  return (
    <span className="gt-reel" aria-label={`Category: ${now}`}>
      <span className="gt-reel-in" key={question.id} aria-hidden="true" style={{ "--to": `${-26 * roll.length}px` } as CSSProperties}>
        {roll.map((n, i) => <span key={`${n}${i}`}>{n}</span>)}
        <b>{now}</b>
      </span>
    </span>
  );
};

/** Speed round: the double-points window, lit while it's open; "x2" when you made it. */
const Bonus = ({ game }: { game: Game }) => {
  const { timeLeft, clock, answered, revealed, round, locked } = game;
  const open = !answered && !locked && timeLeft > clock - SPEED_BONUS_S;
  const made = revealed && !!round?.mine?.correct && typeof round.mine.seconds === "number" && round.mine.seconds <= SPEED_BONUS_S;
  useEffect(() => {
    if (made) sounds.land();
  }, [made]);
  return (
    <span className={`gt-bonus${open ? " open" : ""}${made ? " made" : ""}`} role="status">
      {made ? <b key="made">x2 points</b> : open ? "x2 now" : "x2 in 3 s"}
    </span>
  );
};

/** Sudden death: how long you've both lasted, and the stamp when someone is out. */
const Standing = ({ game, theirName }: { game: Game; theirName: string }) => {
  const { index, revealed, round } = game;
  const mine = round?.mine;
  const theirs = round?.theirs;
  const bothIn = revealed && mine?.correct !== undefined && theirs?.correct !== undefined;
  const out = bothIn && mine!.correct !== theirs!.correct ? (mine!.correct ? "them" : "you") : null;
  const lasted = index + (bothIn && !out ? 1 : 0);
  const was = useRef(lasted);
  const [bump, setBump] = useState(0);
  useEffect(() => {
    if (lasted > was.current) setBump((b) => b + 1);
    was.current = lasted;
  }, [lasted]);
  return (
    <>
      <span className="gt-standing" role="status" aria-label={`Both still standing after ${lasted} questions`}>
        Still standing <b key={bump}>{lasted}</b>
      </span>
      {out && (
        <div className="gt-ko" role="alert">
          <span>{out === "you" ? "Knocked out" : `${theirName} is out`}</span>
        </div>
      )}
    </>
  );
};

export default TypeLayer;
