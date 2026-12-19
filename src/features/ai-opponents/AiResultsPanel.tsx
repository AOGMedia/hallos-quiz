import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, X, Clock, RotateCcw, TrendingUp, ChevronDown, Bot } from "lucide-react";
import { useAiOpponents, useAiSummary } from "./hooks";
import { harderOpponent, type AiMatchInfo, type RematchRequest } from "./session";
import { LevelBadge } from "./AiOpponentCard";
import type { AiSummaryQuestion, AiSummarySide } from "./api";

/**
 * After a game against an AI player: what happened on every question for both
 * sides, then "Rematch" and "Try a harder AI". The comparison loads from the
 * server once the game is over; if it can't, the rest of the results screen
 * still works and only this panel says so.
 */
interface AiResultsPanelProps {
  matchId: string;
  ai: AiMatchInfo;
  opponentName: string;
  onLeave: () => void;
}

const Side = ({ side, options, who }: { side: AiSummarySide; options: Record<string, string>; who: string }) => {
  const label = side.answer ? options[side.answer] ?? side.answer.toUpperCase() : null;
  return (
    <div className={`rounded-lg border px-2.5 py-2 min-w-0 ${side.correct ? "border-success/40 bg-success/10" : "border-border bg-secondary"}`}>
      <div className="flex items-center justify-between gap-1 mb-0.5">
        <span className="text-[10px] text-muted-foreground truncate">{who}</span>
        {side.correct ? (
          <Check className="w-3.5 h-3.5 text-success flex-shrink-0" aria-label="Right" />
        ) : side.timedOut ? (
          <Clock className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" aria-label="Ran out of time" />
        ) : (
          <X className="w-3.5 h-3.5 text-destructive flex-shrink-0" aria-label="Wrong" />
        )}
      </div>
      <p className={`text-xs font-medium truncate ${label ? "text-foreground" : "text-muted-foreground italic"}`}>
        {label ?? "No answer"}
      </p>
      <p className="text-[10px] text-muted-foreground mt-0.5">
        {side.seconds != null ? `${side.seconds}s` : "Time up"}
        {side.points > 0 && <span className="text-accent font-semibold"> · +{side.points}</span>}
      </p>
    </div>
  );
};

const Row = ({ q, opponentName }: { q: AiSummaryQuestion; opponentName: string }) => (
  <li className="py-3 border-b border-border last:border-0">
    <p className="text-xs text-foreground mb-1">
      <span className="text-muted-foreground">{q.number}. </span>
      {q.questionText}
    </p>
    <p className="text-[11px] text-muted-foreground mb-2">
      Answer: <span className="text-success font-medium">{q.options[q.correctAnswer] ?? q.correctAnswer.toUpperCase()}</span>
    </p>
    <div className="grid grid-cols-2 gap-2">
      <Side side={q.you} options={q.options} who="You" />
      <Side side={q.opponent} options={q.options} who={opponentName} />
    </div>
  </li>
);

const AiResultsPanel = ({ matchId, ai, opponentName, onLeave }: AiResultsPanelProps) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const { data: summary, isLoading, isError, error, failureReason, refetch } = useAiSummary(matchId, true);
  // Still waiting while the AI finishes its last question (the server says "still playing").
  const waiting = isLoading || failureReason?.code === "STILL_PLAYING" || error?.code === "STILL_PLAYING";
  const { data: opponents } = useAiOpponents();
  const harder = opponents?.opponents ? harderOpponent(opponents.opponents, ai) : null;

  const playAgain = (request: RematchRequest) => {
    onLeave();
    navigate("/lobby", { state: { aiRematch: request } });
  };

  const tally = summary
    ? {
        you: summary.questions.filter((q) => q.you.correct).length,
        ai: summary.questions.filter((q) => q.opponent.correct).length,
        total: summary.questions.length,
      }
    : null;

  return (
    <section className="w-full mb-4" aria-label="Your game against the AI">
      {summary?.endedBy === "opponent_left" && (
        <p className="text-xs text-center text-muted-foreground mb-3">{opponentName} stopped playing, so you win this one.</p>
      )}
      {summary?.endedBy === "you_left" && (
        <p className="text-xs text-center text-muted-foreground mb-3">You left the game, so {opponentName} takes this one.</p>
      )}

      <div className="flex flex-col sm:flex-row gap-2.5 mb-4">
        <button onClick={() => playAgain({ opponentKey: ai.key, categoryId: ai.categoryId })} className="btn-accent flex-1 flex items-center justify-center gap-2 py-3 text-sm">
          <RotateCcw className="w-4 h-4" />
          Rematch {opponentName}
        </button>
        {harder && (
          <button
            onClick={() => playAgain({ opponentKey: harder.key, categoryId: ai.categoryId })}
            className="flex-1 flex items-center justify-center gap-2 py-3 text-sm rounded-xl border border-primary/50 text-primary hover:bg-primary/10 transition-colors"
          >
            <TrendingUp className="w-4 h-4" />
            Try {harder.nickname}
            <LevelBadge level={harder.level} label={harder.levelLabel} />
          </button>
        )}
      </div>

      <div className="bg-card border border-border rounded-xl">
        <button
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left"
        >
          <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Bot className="w-4 h-4 text-accent" />
            Answers side by side
          </span>
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            {tally ? `You ${tally.you}/${tally.total} · ${opponentName} ${tally.ai}/${tally.total}` : waiting ? `${opponentName} is finishing…` : null}
            <ChevronDown className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`} />
          </span>
        </button>

        {open && (
          <div className="px-4 pb-2 border-t border-border">
            {summary ? (
              <ol>
                {summary.questions.map((q) => (
                  <Row key={q.number} q={q} opponentName={opponentName} />
                ))}
              </ol>
            ) : waiting ? (
              <div className="py-4" aria-busy="true">
                <p className="text-xs text-muted-foreground text-center mb-3">Waiting for {opponentName} to finish the last question…</p>
                <div className="space-y-3">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-16 rounded-lg bg-muted animate-pulse" />
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-5 text-center">
                <p className="text-sm text-muted-foreground mb-3">{(isError && error?.message) || "We couldn't load the answers just now."}</p>
                <button onClick={() => refetch()} className="btn-ghost text-sm px-4 py-2">Try again</button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

export default AiResultsPanel;
