import { AlertCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import ChallengeSheet from "@/features/lobby/ChallengeSheet";
import Terms from "@/features/lobby/Terms";

export type ChallengeModalType =
  | "confirm"
  | "waiting"
  | "timeout"
  | "rejected"
  | "accepted"
  | "counter";

interface Player {
  name: string;
  avatar: string;
}

interface ChallengeStatusModalProps {
  /** Morgan clubs, shown on the two pictures. */
  meClub?: import("@/features/clubs/model").ClubId | null;
  opponentClub?: import("@/features/clubs/model").ClubId | null;
  type: ChallengeModalType;
  player: Player;
  challenger?: Player;
  categories: string[];
  wagerAmount?: number;
  counterAmount?: number;
  error?: string | null;
  onClose: () => void;
  onConfirm?: () => void;
  onCancel?: () => void;
  onResend?: () => void;
  onEditTerms?: () => void;
  onBackToLobby?: () => void;
  onAcceptCounter?: () => void;
  onDeclineCounter?: () => void;
  onTimeout?: () => void;
  /** The other player has the challenge on their screen. */
  seen?: boolean;
  /** A type of game, such as "Speed round". Left out for a normal game. */
  gameType?: string | null;
}

const ChallengeStatusModal = ({
  type,
  player,
  challenger,
  categories,
  wagerAmount = 0,
  counterAmount = 0,
  error,
  onClose,
  onConfirm,
  onCancel,
  onResend,
  onEditTerms,
  onBackToLobby,
  onAcceptCounter,
  onDeclineCounter,
  onTimeout,
  seen = false,
  gameType,
  meClub,
  opponentClub,
}: ChallengeStatusModalProps) => {
  const [countdown, setCountdown] = useState(59);
  const lastType = useRef(type);

  useEffect(() => {
    // A fresh wait (first send or Resend) gets a full clock. It used to stay at 0
    // after a timeout, so Resend timed out again at once and seemed to do nothing.
    const fresh = type === "waiting" && lastType.current !== "waiting";
    lastType.current = type;
    if (type !== "waiting") return;
    if (fresh && countdown !== 59) {
      setCountdown(59);
      return;
    }
    if (countdown <= 0) {
      // Auto-transition: countdown expired, trigger timeout UI
      onTimeout?.();
      return;
    }
    const timer = setInterval(() => setCountdown((p) => p - 1), 1000);
    return () => clearInterval(timer);
  }, [type, countdown, onTimeout]); // eslint-disable-line react-hooks/exhaustive-deps

  const closable = type === "confirm" || type === "counter";
  const oops = error && <p className="lb-oops mb-4" role="alert"><AlertCircle className="w-4 h-4" /> {error}</p>;

  return (
    <ChallengeSheet label="Your challenge" me={challenger} opponent={player} meClub={meClub} opponentClub={opponentClub} onClose={closable ? onClose : undefined}>
      <div className="mid">
        {type === "confirm" && (
          <>
            <h2>Ready to challenge {player.name}?</h2>
            {wagerAmount > 0 && <p className="sub">Your points are held until the game ends. The winner takes all.</p>}
            <Terms categories={categories} points={wagerAmount} gameType={gameType} />
            {oops}
            <div className="lb-acts">
              <button onClick={onCancel} className="lb-btn">Not now</button>
              <button onClick={onConfirm} disabled={!onConfirm} className="lb-btn main">Yes, challenge</button>
            </div>
          </>
        )}

        {type === "waiting" && (
          <>
            <h2>Waiting for {player.name}</h2>
            <p className="sub" role="status">{seen ? `${player.name} has seen your challenge.` : `Sent. ${player.name} hasn't opened it yet.`}</p>
            <div className="lb-clock" role="timer" aria-label={`${countdown} seconds left`}>
              <div><i style={{ transform: `scaleX(${Math.max(0, countdown - 1) / 59})` }} /></div>
              <b>{countdown}</b>
            </div>
            <Terms categories={categories} points={wagerAmount} gameType={gameType} />
            <button onClick={onCancel} className="lb-btn lb-full">Cancel challenge</button>
          </>
        )}

        {type === "timeout" && (
          <>
            <h2>Time's up</h2>
            <p className="sub">{player.name} didn't answer in time.</p>
            <Terms categories={categories} points={wagerAmount} gameType={gameType} />
            <div className="lb-acts">
              <button onClick={onCancel} className="lb-btn">Back to lobby</button>
              {onResend && <button onClick={onResend} className="lb-btn main">Resend</button>}
            </div>
          </>
        )}

        {type === "rejected" && (
          <>
            <h2>Not this time</h2>
            <p className="sub">{player.name} declined your challenge.</p>
            <Terms categories={categories} points={wagerAmount} gameType={gameType} pointsLabel="Points returned" />
            <div className="lb-acts">
              {onEditTerms && <button onClick={onEditTerms} className="lb-btn">Change the terms</button>}
              <button onClick={onBackToLobby} className="lb-btn main">Back to lobby</button>
            </div>
          </>
        )}

        {type === "accepted" && (
          <div className="lb-hit" role="status">
            <h2>{player.name} accepted!</h2>
            <p className="sub">Get ready</p>
          </div>
        )}

        {type === "counter" && (
          <>
            <h2>{player.name} wants to change the points</h2>
            <dl className="lb-terms">
              <div><dt>Category</dt><dd>{categories.join(", ")}</dd></div>
              <div><dt>Your offer</dt><dd className="lb-num">{wagerAmount.toLocaleString()} MP</dd></div>
              <div><dt>Their offer</dt><dd className="mp lb-num">{counterAmount.toLocaleString()} MP</dd></div>
            </dl>
            {oops}
            <div className="lb-acts">
              <button onClick={onDeclineCounter} className="lb-btn">Decline</button>
              <button onClick={onAcceptCounter} className="lb-btn main">Accept {counterAmount.toLocaleString()} MP</button>
            </div>
          </>
        )}
      </div>
    </ChallengeSheet>
  );
};

export default ChallengeStatusModal;
