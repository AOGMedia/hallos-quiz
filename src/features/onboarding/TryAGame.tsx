import { useEffect, useRef, useState } from "react";
import { aiAvatar } from "@/features/ai-opponents/avatars";
import { sounds } from "@/features/face-off/sounds";
import { POINTS, PRACTICE, scoreFor } from "@/features/guide/content";
import { Nobody } from "./Cast";

/** What Zara picks for each practice question: she gets some of them wrong. */
const ZARA_PICKS = [0, 2, 0, 0, 1];
const ZARA_THINKS_MS = 1100;

/** A question against Zara, just for fun: nothing here is saved. */
const TryAGame = ({ onNext }: { onNext: () => void }) => {
  const [at, setAt] = useState(0);
  const [score, setScore] = useState({ you: 0, zara: 0 });
  const [answer, setAnswer] = useState<{ pick: number; seconds: number } | null>(null);
  const [shown, setShown] = useState(false);
  const started = useRef(performance.now());

  const n = at % PRACTICE.length;
  const { q, options, right } = PRACTICE[n];
  const zara = ZARA_PICKS[n];
  const points = answer ? scoreFor(answer.pick === right, answer.seconds) : 0;

  // You answer first, then Zara. Both picks show together, as in a real game.
  useEffect(() => {
    if (!answer) return;
    const timer = setTimeout(() => {
      setShown(true);
      setScore((s) => ({ you: s.you + points, zara: s.zara + (zara === right ? POINTS.easy : 0) }));
      if (points) sounds.right();
      else sounds.wrong();
    }, ZARA_THINKS_MS);
    return () => clearTimeout(timer);
  }, [answer, points, zara, right]);

  const choose = (pick: number) => {
    if (answer) return;
    sounds.tap();
    setAnswer({ pick, seconds: (performance.now() - started.current) / 1000 });
  };
  const another = () => {
    started.current = performance.now();
    setAnswer(null);
    setShown(false);
    setAt((x) => x + 1);
  };

  const look = (i: number) => {
    if (!answer) return "";
    if (!shown) return i === answer.pick ? "" : "dim";
    return i === right ? "ok" : i === answer.pick ? "miss" : "dim";
  };
  const why = !points
    ? ""
    : points > POINTS.easy
    ? `${POINTS.easy} for the answer, ${POINTS.fast} for being quick. `
    : `${POINTS.easy} for the answer. Answer within ${POINTS.fastSeconds} seconds for ${POINTS.fast} more. `;

  return (
    <>
      <div className="ob-duo">
        <div className="half l"><Nobody /><div className="plate"><span>You</span><b className="lb-num">{score.you}</b></div></div>
        <div className="half r"><img src={aiAvatar("zara")} alt="" /><div className="plate"><b className="lb-num">{score.zara}</b><span>Zara</span></div></div>
      </div>
      <div className="ob-try">
        <h1>{q}</h1>
        <div className={`fast${answer ? " off" : ""}`} aria-hidden="true"><span>Speed bonus</span><div><i key={at} /></div></div>
        <div className="ops">
          {options.map((text, i) => (
            <button type="button" key={text} className={look(i)} disabled={!!answer} onClick={() => choose(i)}>
              <em aria-hidden="true">{"ABCD"[i]}</em>{text}
            </button>
          ))}
        </div>
        <p className="say" aria-live="polite">
          {!answer ? (
            <>Your turn<small>Have a go. This one is just for fun.</small></>
          ) : !shown ? (
            <>Zara's turn<small>Zara is choosing.</small></>
          ) : (
            <>{points ? `Correct, +${points}` : `It was ${options[right]}`}<small>{why}Zara picked {options[zara]}{zara === answer.pick ? " too" : ""}.</small></>
          )}
        </p>
        <div className="next">
          {shown && (
            <>
              <button type="button" className="lb-btn" onClick={another}>Another one</button>
              <button type="button" className="lb-btn main" onClick={onNext}>Next</button>
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default TryAGame;
