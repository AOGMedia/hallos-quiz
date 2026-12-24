import { Loader2 } from "lucide-react";
import Face from "@/features/face-off/Face";
import { record } from "@/features/lobby/record";
import type { Challenge } from "@/lib/api/lobby";

interface ChallengeCardProps {
  challenge: Challenge;
  onAccept: (id: string) => void;
  onDecline: (id: string) => void;
  isAccepting?: boolean;
  isDeclining?: boolean;
  /** An answer to any challenge is on its way: hold the buttons. */
  busy?: boolean;
  userBalance?: number;
}

function timeLeft(expiresAt: string): string {
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return "expired";
  const mins = Math.floor(diff / 60000);
  const hrs = Math.floor(mins / 60);
  if (hrs > 0) return `${hrs}h ${mins % 60}m left`;
  return mins < 1 ? "under a minute left" : `${mins}m left`;
}

const ChallengeCard = ({ challenge, onAccept, onDecline, isAccepting, isDeclining, busy, userBalance }: ChallengeCardProps) => {
  const canAfford = userBalance === undefined || userBalance >= challenge.wagerAmount;
  const displayName = challenge.challengerNickname ?? challenge.creatorUsername ?? `Player #${challenge.creatorId}`;
  const points = Number(challenge.wagerAmount);

  return (
    <article className="lb-offer" aria-label={`Challenge from ${displayName}`}>
      <div className="pic"><Face name={displayName} avatar={challenge.challengerAvatar} side="you" lazy /></div>
      <div className="txt">
        <h3 className="lb-cut">{displayName}</h3>
        {challenge.challengerWins !== undefined && <p>{record(challenge.challengerWins, challenge.challengerLosses)}</p>}
        <p>{challenge.gameType ? `${challenge.gameType.name}, ` : ""}{challenge.categoryName}, {timeLeft(challenge.expiresAt)}</p>
        <p className="lb-pot lb-num">{points > 0 ? `${points.toLocaleString()} MP` : "Free"}</p>
        <p>{points > 0 ? "each, winner takes all" : "no points at stake"}</p>
        <div className="acts">
          <button className="lb-btn main" onClick={() => onAccept(challenge.id)} disabled={busy || !canAfford}>
            {isAccepting && <Loader2 className="w-4 h-4 animate-spin" />}
            {isAccepting ? "Accepting" : !canAfford ? `Need ${points.toLocaleString()} MP` : "Accept"}
          </button>
          <button className="lb-btn" onClick={() => onDecline(challenge.id)} disabled={busy}>
            {isDeclining && <Loader2 className="w-4 h-4 animate-spin" />}
            Decline
          </button>
        </div>
      </div>
    </article>
  );
};

export default ChallengeCard;
