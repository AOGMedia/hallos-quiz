import Poster from "@/features/lobby/Poster";
import type { AiLevel, AiOpponent } from "./api";

const BARS: Record<AiLevel, number> = { rookie: 1, pro: 2, genius: 3 };

interface AiOpponentCardProps {
  opponent: AiOpponent;
  onPlay: () => void;
  onPeek?: () => void;
}

/** An AI player, on the same poster as a person, with how strong they are as 1 to 3 bars. */
const AiOpponentCard = ({ opponent, onPlay, onPeek }: AiOpponentCardProps) => (
  <Poster
    ai
    name={opponent.nickname}
    avatar={opponent.avatarUrl}
    label={`${opponent.nickname}, AI player, ${opponent.levelLabel}`}
    onChallenge={onPlay}
    onPeek={onPeek}
    badge={
      <span className="lb-bars" aria-hidden="true">
        {[1, 2, 3].map((i) => <i key={i} className={i <= (BARS[opponent.level] ?? 2) ? "on" : ""} />)}
      </span>
    }
  >
    <p>
      {opponent.levelLabel}. {opponent.strong.length ? `Good at ${opponent.strong.slice(0, 2).join(", ")}` : "All-rounder"}
    </p>
  </Poster>
);

export default AiOpponentCard;
