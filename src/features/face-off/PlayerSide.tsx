import { forwardRef, useEffect, useRef, useState } from "react";
import Face, { type Player } from "./Face";

interface PlayerSideProps extends Player {
  side: "you" | "opp";
  isAI?: boolean;
  score: number;
  /** Dimmed while the other side is playing. */
  waiting: boolean;
  /** Flashes when the answer is shown. */
  result?: "good" | "bad";
  /** A quick reaction this player just sent. */
  say?: string | null;
}

const COUNT_DELAY_MS = 650; // the points fly across first

/** One player: their picture, name and score. The ref is the score, for points to fly to. */
const PlayerSide = forwardRef<HTMLSpanElement, PlayerSideProps>(({ side, name, avatar, isAI, score, waiting, result, say }, ref) => {
  const [shown, setShown] = useState(score);
  const last = useRef(score);
  useEffect(() => {
    if (score === last.current) return;
    const timer = setTimeout(() => {
      last.current = score;
      setShown(score);
    }, COUNT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [score]);

  return (
    <div className={`fo-side ${side} ${waiting ? "off" : ""} ${result ?? ""}`}>
      <div className="fo-pic"><Face name={name} avatar={avatar} side={side} /></div>
      {say && <span key={say} className="cx-say" role="status">{say}</span>}
      <div className="fo-plate">
        <span className="fo-name">{side === "you" ? "You" : name}</span>
        {isAI && <span className="fo-ai">AI</span>}
        <span ref={ref} key={shown} className={`fo-num ${shown ? "up" : ""}`}>{shown}</span>
      </div>
    </div>
  );
});
PlayerSide.displayName = "PlayerSide";

export default PlayerSide;
