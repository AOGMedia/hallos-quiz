import { useRef, useState } from "react";
import { sounds } from "@/features/face-off/sounds";
import { POINTS, PRACTICE, scoreFor } from "./content";

/** A question to try. The first waits for you; after that the clock runs. */
const TryQuestion = () => {
  const [at, setAt] = useState(0);
  const [timed, setTimed] = useState(false);
  const [answer, setAnswer] = useState<{ pick: number; seconds: number } | null>(null);
  const started = useRef(0);
  const { q, options, right } = PRACTICE[at % PRACTICE.length];

  const choose = (pick: number) => {
    if (answer) return;
    const seconds = timed ? (performance.now() - started.current) / 1000 : 0;
    setAnswer({ pick, seconds });
    if (pick === right) sounds.right();
    else sounds.wrong();
  };
  const another = () => {
    started.current = performance.now();
    setAnswer(null);
    setTimed(true);
    setAt((n) => n + 1);
  };

  const points = answer ? scoreFor(answer.pick === right, answer.seconds) : null;
  const note = points === null
    ? timed ? `Beat the yellow bar for ${POINTS.fast} extra` : "The most an easy question can give you"
    : points === 0
    ? `It was ${options[right]}. Wrong answers never take points away`
    : points > POINTS.easy
    ? `${POINTS.easy} for the right answer, ${POINTS.fast} for speed`
    : `${POINTS.easy} for the right answer. ${answer!.seconds.toFixed(1)} seconds was too slow for the extra ${POINTS.fast}`;

  return (
    <section className="gd-try" aria-label="Try a question">
      <div className="l">
        <h2>Try one, just for fun</h2>
        <p>Right answers score. Fast right answers score more.</p>
        <div className="pts" aria-live="polite">
          <b className="lb-num">{points === null ? (timed ? "?" : `${POINTS.easy} + ${POINTS.fast}`) : points ? `+${points}` : "0"}</b>
          <small>{note}</small>
        </div>
      </div>
      <div className="r">
        <div className="clock" aria-hidden="true"><b key={at} className={timed ? (answer ? "run stop" : "run") : ""} /></div>
        <p className="q">{q}</p>
        <div className="ops">
          {options.map((text, i) => (
            <button
              key={text}
              disabled={!!answer}
              className={!answer ? "" : i === right ? "ok" : i === answer.pick ? "bad" : "dim"}
              onClick={() => choose(i)}
            >
              {text}
            </button>
          ))}
        </div>
        <div className="next">{answer && <button className="lb-btn" onClick={another}>Try another</button>}</div>
      </div>
    </section>
  );
};

export default TryQuestion;
