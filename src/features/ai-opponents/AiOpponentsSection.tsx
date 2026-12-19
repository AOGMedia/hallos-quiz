import { forwardRef } from "react";
import { Bot } from "lucide-react";
import AiOpponentCard from "./AiOpponentCard";
import { useAiOpponents } from "./hooks";
import type { AiOpponent } from "./api";

/**
 * "AI players" in the lobby. Renders nothing when AI players are off or
 * can't be loaded, so the lobby looks exactly as before in that case.
 *
 * Phones: one swipeable row (snap scrolling, no blur). Larger screens: a grid.
 */
interface AiOpponentsSectionProps {
  onPlay: (opponent: AiOpponent) => void;
}

const AiOpponentsSection = forwardRef<HTMLElement, AiOpponentsSectionProps>(({ onPlay }, ref) => {
  const { data, isLoading } = useAiOpponents();

  // Nothing while loading: AI players may be switched off, and a skeleton that
  // then disappears would make the lobby jump for everyone.
  if (isLoading || !data?.enabled || data.opponents.length === 0) return null;

  const remaining = data.limits?.remaining;

  return (
    <section ref={ref} aria-labelledby="ai-practice-title" className="flex flex-col gap-3 scroll-mt-4">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id="ai-practice-title" className="flex items-center gap-2 text-sm sm:text-base font-semibold text-foreground">
            <Bot className="w-4 h-4 text-accent" />
            AI players
          </h2>
          <p className="text-xs text-muted-foreground">Free matches. They never count toward your record.</p>
        </div>
        {typeof remaining === "number" && (
          <span className={`text-[11px] flex-shrink-0 ${remaining === 0 ? "text-warning" : "text-muted-foreground"}`}>
            {remaining === 0 ? "Break time" : `${remaining} left this hour`}
          </span>
        )}
      </div>

      {/* Same grid as the players below; a swipeable row on phones */}
      <div className="-mx-4 px-4 sm:mx-0 sm:px-0 flex sm:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 overflow-x-auto sm:overflow-visible snap-x snap-mandatory pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {data.opponents.map((o) => (
          <div key={o.key} className="min-w-[15rem] sm:min-w-0">
            <AiOpponentCard opponent={o} onPlay={() => onPlay(o)} />
          </div>
        ))}
      </div>
    </section>
  );
});

AiOpponentsSection.displayName = "AiOpponentsSection";

export default AiOpponentsSection;
