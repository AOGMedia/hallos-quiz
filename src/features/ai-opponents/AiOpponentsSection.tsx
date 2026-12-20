import AiOpponentCard from "./AiOpponentCard";
import { useAiOpponents } from "./hooks";
import type { AiOpponent } from "./api";

interface AiOpponentsSectionProps {
  onPlay: (opponent: AiOpponent) => void;
  onPeek?: (opponent: AiOpponent) => void;
  /** Only show players whose name contains this. */
  search?: string;
}

/**
 * "AI players" in the lobby. Renders nothing when AI players are off or can't
 * be loaded, and nothing while loading: they may be switched off, and a
 * placeholder that then disappears would make the lobby jump.
 */
const AiOpponentsSection = ({ onPlay, onPeek, search = "" }: AiOpponentsSectionProps) => {
  const { data } = useAiOpponents();
  const shown = data?.enabled ? data.opponents.filter((o) => o.nickname.toLowerCase().includes(search.toLowerCase())) : [];
  if (shown.length === 0) return null;

  const remaining = data?.limits?.remaining;

  return (
    <section aria-labelledby="ai-players-title">
      <div className="lb-head">
        <h2 id="ai-players-title">AI players</h2>
        <p>Free matches. They never count toward your record.</p>
        {typeof remaining === "number" && (
          <p className={`end ${remaining === 0 ? "out" : ""}`}>{remaining === 0 ? "Break time" : `${remaining} left this hour`}</p>
        )}
      </div>
      <div className="lb-wall ai">
        {shown.map((o) => (
          <AiOpponentCard key={o.key} opponent={o} onPlay={() => onPlay(o)} onPeek={() => onPeek?.(o)} />
        ))}
      </div>
    </section>
  );
};

export default AiOpponentsSection;
