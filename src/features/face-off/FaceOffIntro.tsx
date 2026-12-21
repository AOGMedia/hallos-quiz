import { useEffect, useRef, useState } from "react";
import Face, { type Player } from "./Face";
import { sounds } from "./sounds";

interface FaceOffIntroProps {
  me: Player;
  them: Player;
  onDone: () => void;
}

/** Both players face to face, then 3, 2, 1. Always 4 seconds, so two people start together. */
const FaceOffIntro = ({ me, them, onDone }: FaceOffIntroProps) => {
  const [count, setCount] = useState(3);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    sounds.count();
    const timers = [2, 1].map((n, i) =>
      setTimeout(() => {
        setCount(n);
        sounds.count();
      }, 2000 + i * 1000)
    );
    timers.push(
      setTimeout(() => {
        sounds.go();
        done.current();
      }, 4000)
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <div className="fo">
      <div className="fo-vs" role="img" aria-label={`You against ${them.name}`}>
        <div className="fo-half a">
          <div className="fo-pic"><Face {...me} side="you" /></div>
          <h2>You</h2>
        </div>
        <div className="fo-half b">
          <div className="fo-pic"><Face {...them} side="opp" /></div>
          <h2>{them.name}</h2>
        </div>
        <div className="fo-count"><span key={count}>{count}</span></div>
      </div>
    </div>
  );
};

export default FaceOffIntro;
