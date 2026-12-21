import { useState } from "react";
import { avatars } from "@/data/gameData";
import { CP_TO_NGN, MIN_WITHDRAW, WITHDRAW_FEE } from "@/data/walletData";
import { WELCOME_MP } from "@/features/guide/content";
import { formatMP } from "@/lib/helpers/formatMP";
import { Nobody } from "./Cast";

/** The example game: what each player puts in. */
const EACH = 50;

/** How Morgan Points move between two players, losing included. */
const WinnerTakesAll = ({ onNext }: { onNext: () => void }) => {
  const [won, setWon] = useState(true);
  return (
    <div className="ob-pot">
      <h1>The winner takes it all</h1>
      <p className="lead">You play for Morgan Points, or MP. Both players put in the same amount, and the winner gets both.</p>
      <div className="deal">
        <div className="a"><div className="pic"><Nobody /></div><div className="tx"><b>{EACH} MP</b><span>You put in</span></div></div>
        <div className="b"><div className="pic"><img src={avatars[5]} alt="" /></div><div className="tx"><b>{EACH} MP</b><span>They put in</span></div></div>
        <div className="c"><div><b>{EACH * 2} MP</b><span>Winner gets</span></div></div>
      </div>
      <div className="res">
        <div className="lb-chips" role="group" aria-label="How the game ends">
          <button type="button" className="lb-chip" aria-pressed={won} onClick={() => setWon(true)}>If you win</button>
          <button type="button" className="lb-chip" aria-pressed={!won} onClick={() => setWon(false)}>If you lose</button>
        </div>
        <p aria-live="polite">You start with {WELCOME_MP} MP and end with <b className={won ? "gold" : ""}>{won ? WELCOME_MP + EACH : WELCOME_MP - EACH} MP</b></p>
      </div>
      <ul className="facts">
        <li><b className="gold">{WELCOME_MP} MP free</b><span>Yours when you set up your player.</span></li>
        <li><b>AI players cost nothing</b><span>No MP to win or lose, good for warming up.</span></li>
        <li><b>1 MP is worth ₦{CP_TO_NGN}</b><span>Move it out from {formatMP(MIN_WITHDRAW)} MP. There is a {WITHDRAW_FEE * 100}% fee.</span></li>
      </ul>
      <div className="next"><button type="button" className="lb-btn main" onClick={onNext}>Make your player</button></div>
    </div>
  );
};

export default WinnerTakesAll;
