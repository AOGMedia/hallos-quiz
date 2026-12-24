import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import ChallengeSheet from "@/features/lobby/ChallengeSheet";
import type { ClubId } from "@/features/clubs/model";
import Terms from "@/features/lobby/Terms";
import TypeBadge from "@/features/game-types/TypeBadge";
import { TYPES } from "@/features/game-types/model";

interface IncomingChallengeModalProps {
  challenger: {
    name: string;
    avatar: string;
  };
  me: {
    name: string;
    avatar: string;
  };
  categories: string[];
  wagerAmount: number;
  /** A special type of game. Those are free for now, so there are no points to change. */
  gameType?: import("@/features/game-types/model").TypeId | null;
  expiresInSeconds?: number;
  onAccept: () => void;
  onDecline: () => void;
  onCounter: (newAmount: number) => void;
  onClose: () => void;
  counterError?: string | null;
  acceptError?: string | null;
  isAccepting?: boolean;
  /** Morgan clubs, shown on the two pictures. */
  myClub?: ClubId | null;
  challengerClub?: ClubId | null;
}

const COUNTER_PRESETS = [50, 100, 200, 500];

const IncomingChallengeModal = ({
  challenger,
  me,
  categories,
  wagerAmount,
  gameType,
  expiresInSeconds = 59,
  onAccept,
  onDecline,
  onCounter,
  onClose,
  counterError: externalCounterError,
  acceptError,
  isAccepting = false,
  myClub,
  challengerClub,
}: IncomingChallengeModalProps) => {
  const [timeLeft, setTimeLeft] = useState(expiresInSeconds);
  const [showCounter, setShowCounter] = useState(false);
  const [counterError, setCounterError] = useState<string | null>(null);

  // Sync external error into local state
  useEffect(() => {
    if (externalCounterError) setCounterError(externalCounterError);
  }, [externalCounterError]);
  const [counterAmount, setCounterAmount] = useState(wagerAmount);
  const [customCounter, setCustomCounter] = useState("");

  useEffect(() => {
    if (timeLeft <= 0) return;
    const t = setInterval(() => setTimeLeft((p) => p - 1), 1000);
    return () => clearInterval(t);
  }, [timeLeft]);

  const effectiveCounter = customCounter ? parseInt(customCounter) || 0 : counterAmount;

  const handleCounter = () => {
    if (effectiveCounter > 0) {
      setCounterError(null);
      onCounter(effectiveCounter);
    }
  };

  return (
    <ChallengeSheet label={`${challenger.name} challenged you`} me={me} opponent={challenger} meClub={myClub} opponentClub={challengerClub} onClose={onClose} badge={gameType ? <TypeBadge type={gameType} /> : undefined}>
      <div className="mid">
        <h2>{challenger.name} challenged you</h2>
        <div className="lb-clock" role="timer" aria-label={`${timeLeft} seconds to answer`}>
          <div><i style={{ transform: `scaleX(${Math.min(1, Math.max(0, timeLeft - 1) / 59)})` }} /></div>
          <b>{timeLeft}</b>
        </div>
        <Terms categories={categories} points={wagerAmount} gameType={gameType ? TYPES[gameType].name : null} />
      </div>

      {showCounter ? (
        <>
          <div className="lb-part">
            <div className="top"><h3>Offer different points</h3></div>
            <div className="lb-chips">
              {COUNTER_PRESETS.map((p) => (
                <button
                  key={p}
                  className="lb-chip"
                  aria-pressed={counterAmount === p && !customCounter}
                  onClick={() => { setCounterAmount(p); setCustomCounter(""); }}
                >
                  {p} MP
                </button>
              ))}
            </div>
            <label className="lb-field wide">
              <input
                type="number"
                inputMode="numeric"
                min={1}
                value={customCounter}
                onChange={(e) => setCustomCounter(e.target.value)}
                placeholder="Or type an amount"
                aria-label="Your own amount in Morgan Points"
              />
              MP
            </label>
          </div>
          {counterError && <p className="lb-oops mb-4" role="alert">{counterError}</p>}
          <div className="lb-acts">
            <button onClick={() => setShowCounter(false)} className="lb-btn">Back</button>
            <button onClick={handleCounter} disabled={effectiveCounter <= 0} className="lb-btn main">
              {effectiveCounter > 0 ? `Offer ${effectiveCounter.toLocaleString()} MP` : "Pick an amount"}
            </button>
          </div>
        </>
      ) : (
        <>
          {acceptError && <p className="lb-oops mb-4" role="alert">{acceptError}</p>}
          <button onClick={onAccept} disabled={isAccepting} className="lb-btn main lb-full mb-4">
            {isAccepting && <Loader2 className="w-5 h-5 animate-spin" />}
            {isAccepting ? "Joining" : "Accept"}
          </button>
          <div className="lb-acts">
            <button onClick={onDecline} disabled={isAccepting} className="lb-btn">Decline</button>
            {!gameType && <button onClick={() => setShowCounter(true)} disabled={isAccepting} className="lb-btn">Change points</button>}
          </div>
        </>
      )}
    </ChallengeSheet>
  );
};

export default IncomingChallengeModal;
