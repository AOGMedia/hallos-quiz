import { useEffect, useRef, useState } from "react";
import Face, { type Player } from "./Face";
import { sounds } from "./sounds";
import { entranceClass, frameShadow } from "@/features/climb/cards";
import "@/features/climb/climb4.css";
import TypeIntro from "@/features/game-types/TypeIntro";
import { isType } from "@/features/game-types/model";

/** What a player wears from the album, shown in the intro only. Missing means the intro is as it always was. */
export interface IntroLook { frame?: string | null; entrance?: string | null }
const FrameOver = ({ name }: { name?: string | null }) => {
  const shadow = frameShadow(name);
  return shadow ? <span className="cx-frame" style={{ boxShadow: shadow }} aria-hidden="true" /> : null;
};

interface FaceOffIntroProps {
  me: Player;
  them: Player;
  onDone: () => void;
  myLook?: IntroLook | null;
  theirLook?: IntroLook | null;
  /** A special type of game: its card shows over the countdown. */
  type?: string | null;
}

/** Both players face to face, then 3, 2, 1. Always 4 seconds, so two people start together. */
const FaceOffIntro = ({ me, them, onDone, myLook, theirLook, type }: FaceOffIntroProps) => {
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
          <div className={`fo-pic ${myLook?.entrance && myLook.entrance !== "Classic" ? entranceClass(myLook.entrance) : ""}`}><Face {...me} side="you" /><FrameOver name={myLook?.frame} /></div>
          <h2>You</h2>
        </div>
        <div className="fo-half b">
          <div className="fo-pic"><Face {...them} side="opp" /><FrameOver name={theirLook?.frame} /></div>
          <h2>{them.name}</h2>
        </div>
        <div className="fo-count"><span key={count}>{count}</span></div>
      </div>
      {isType(type) && <TypeIntro type={type} />}
    </div>
  );
};

export default FaceOffIntro;
