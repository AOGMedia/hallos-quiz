import { useEffect, useState } from "react";
import { formatMP } from "@/lib/helpers/formatMP";
import { CastWithYou } from "./Cast";
import "@/features/lobby/lobby.css";
import "./onboarding.css";

const COUNT_FROM_MS = 650;
const COUNT_FOR_MS = 700;

interface YoureInProps {
  name: string;
  avatar: string;
  mp: number;
  /** What the button says. */
  next: string;
  onNext: () => void;
}

/** The new player joins the line-up, and their free points count up. */
const YoureIn = ({ name, avatar, mp, next, onNext }: YoureInProps) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    window.scrollTo(0, 0);
    const from = performance.now() + COUNT_FROM_MS;
    const timer = setInterval(() => {
      const part = Math.min(1, Math.max(0, (performance.now() - from) / COUNT_FOR_MS));
      setCount(Math.round(mp * part));
      if (part === 1) {
        setCount(mp);
        clearInterval(timer);
      }
    }, 30);
    return () => clearInterval(timer);
  }, [mp]);

  return (
    <div className="lb ob">
      <main>
        <CastWithYou name={name} avatar={avatar} />
        <div className="ob-hi in">
          <div>
            <h1>You're in, <span className={name.length > 13 ? "long" : ""}>{name}</span></h1>
            <p className="mp lb-num" aria-label={`${formatMP(mp)} MP to play with`}>{formatMP(count)} MP to play with</p>
          </div>
          <div className="do"><button type="button" className="lb-btn main" onClick={onNext} autoFocus>{next}</button></div>
        </div>
      </main>
    </div>
  );
};

export default YoureIn;
