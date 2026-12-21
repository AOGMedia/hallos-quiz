import { useEffect, useState } from "react";

/** Counts down the break. We are taken in by the server's word, not by this reaching zero. */
const NextRound = ({ round, at }: { round: number; at: number }) => {
  const left = () => Math.max(0, Math.ceil((at - Date.now()) / 1000));
  const [secs, setSecs] = useState(left);
  useEffect(() => {
    const timer = setInterval(() => setSecs(left()), 250);
    return () => clearInterval(timer);
  }, [at]); // eslint-disable-line react-hooks/exhaustive-deps

  return <p className="next" role="timer">{secs > 0 ? <>Round {round} starts in <b className="lb-num">{secs}</b></> : `Starting round ${round}`}</p>;
};

export default NextRound;
