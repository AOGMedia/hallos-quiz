import type { LiveMatchResult } from "@/lib/api/lobby";

/** Seconds each result takes to cross the strip. Higher reads slower. */
const SECONDS_PER_ITEM = 6;
const MIN_SECONDS = 24;

function timeAgo(endedAt: number): string {
  const seconds = Math.max(0, Math.floor((Date.now() - endedAt) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  return `${Math.floor(minutes / 60)}h ago`;
}

const Result = ({ result }: { result: LiveMatchResult }) => {
  const [a, b] = result.players;
  if (!a || !b) return null;

  // The winner reads first: "X beat Y". A draw keeps the original order.
  const hasWinner = result.winnerId != null;
  const [first, second] = hasWinner && b.userId === result.winnerId ? [b, a] : [a, b];

  return (
    <span className="item">
      <b>{first.nickname}</b> {hasWinner ? "beat" : "drew with"} <b>{second.nickname}</b>, {first.score} to {second.score}, {timeAgo(result.endedAt)}
    </span>
  );
};

/**
 * A gliding strip of recently finished matches: any number of them in one
 * line, and the page never moves when one lands. The list is drawn twice and
 * the track moves exactly half its width, so the loop has no visible seam.
 */
const RecentResultsTicker = ({ results }: { results: LiveMatchResult[] }) => {
  if (results.length === 0) return null;

  return (
    <div className="lb-news ticker-track">
      <div className="track animate-ticker" style={{ animationDuration: `${Math.max(MIN_SECONDS, results.length * SECONDS_PER_ITEM)}s` }}>
        {[false, true].map((copy) => (
          <div key={String(copy)} className="pass" aria-hidden={copy || undefined}>
            {results.map((result) => <Result key={result.matchId} result={result} />)}
          </div>
        ))}
      </div>
    </div>
  );
};

export default RecentResultsTicker;
