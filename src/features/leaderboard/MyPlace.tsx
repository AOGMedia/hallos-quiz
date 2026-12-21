import { useEffect, useState } from "react";
import Face from "@/features/face-off/Face";
import type { Climb } from "./rows";

interface MyPlaceProps {
  name: string;
  avatar?: string;
  rank: number | null;
  totalPlayers: number;
  climb: Climb | null;
}

/** Your rank, and how far you are from the next player up. */
const MyPlace = ({ name, avatar, rank, totalPlayers, climb }: MyPlaceProps) => {
  const [grown, setGrown] = useState(0);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setGrown(climb?.progress ?? 0));
    return () => cancelAnimationFrame(frame);
  }, [climb?.progress]);

  if (!rank) {
    return (
      <section className="lbd-me" aria-label="Your place">
        <div className="face"><Face name={name} avatar={avatar} side="you" /></div>
        <p className="t"><b>You're not on the board yet</b><span>Win a match with Morgan Points on it to get your place.</span></p>
      </section>
    );
  }

  // Only first place is top. Level on points with someone above is not top.
  const top = rank === 1;
  const chasing = !top && climb?.above;
  return (
    <section className="lbd-me" aria-label="Your place">
      <div className="face"><Face name={name} avatar={avatar} side="you" /></div>
      <p className="rank"><span className="r lb-num">#{rank.toLocaleString("en")}</span> <span className="of">of {totalPlayers.toLocaleString("en")}</span></p>
      <p className="t">
        {top ? (
          <><b>You're top of the board</b><span>Everyone is chasing you now.</span></>
        ) : chasing ? (
          <><b>{climb!.behind.toLocaleString("en")} MP behind {climb!.above!.name}</b><span>Win matches with Morgan Points on them to climb.</span></>
        ) : climb?.level ? (
          <><b>Level with {climb.level.name}</b><span>Win a match with Morgan Points on it to pass them.</span></>
        ) : (
          <><b>Keep climbing</b><span>Win matches with Morgan Points on them to move up.</span></>
        )}
      </p>
      {chasing && (
        <div className="bar" aria-hidden="true">
          <i><b style={{ width: `${Math.round(grown * 100)}%` }} /></i>
          <small>Closing in on #{climb.above!.rank.toLocaleString("en")}</small>
        </div>
      )}
    </section>
  );
};

export default MyPlace;
