import { Trophy } from "lucide-react";
import Face from "@/features/face-off/Face";
import { useLiveMatches } from "@/hooks/useLiveMatches";
import RecentResultsTicker from "./RecentResultsTicker";
import type { LiveMatch } from "@/lib/api/lobby";

const MAX_SEGMENTS = 20;

const LiveMatchCard = ({ match }: { match: LiveMatch }) => {
  const [p1, p2] = match.players;
  if (!p1 || !p2) return null;

  // Progress is the further along of the two: how far through the match is,
  // not how far one particular player is.
  const answered = Math.max(p1.answered, p2.answered);
  const total = match.totalQuestions ?? 0;
  const segments = Math.min(total, MAX_SEGMENTS);
  const done = total > 0 ? Math.round((Math.min(answered, total) / total) * segments) : 0;
  const progress = total ? `, question ${Math.min(answered + 1, total)} of ${total}` : "";

  return (
    <article className="lb-duel" aria-label={`${p1.nickname} ${p1.score}, ${p2.nickname} ${p2.score}${progress}`}>
      {match.matchType === "tournament" && (
        <p className="cup">
          <Trophy className="w-4 h-4 flex-none" />
          <span className="lb-cut">
            {match.tournamentName ?? "Tournament"}
            {match.roundNumber ? `, round ${match.roundNumber}` : ""}
          </span>
        </p>
      )}
      {[p1, p2].map((player, i) => (
        <div key={player.userId} className={`side ${i ? "opp" : "you"}`}>
          <div className="pic"><Face name={player.nickname} avatar={player.avatarUrl ?? undefined} side={i ? "opp" : "you"} lazy /></div>
          <div className="who">
            <span className="lb-cut">{player.nickname}</span>
            <b className="lb-num">{player.score}</b>
          </div>
        </div>
      ))}
      {segments > 0 && (
        <ol aria-hidden="true">
          {Array.from({ length: segments }, (_, i) => <li key={i} className={i < done ? "done" : ""} />)}
        </ol>
      )}
    </article>
  );
};

/**
 * "Live now": matches being played right now, so the lobby feels inhabited.
 * Renders nothing when nothing is in play and nothing finished recently.
 */
const LiveMatchesPanel = () => {
  const { matches, results } = useLiveMatches();
  const hasLive = matches.length > 0;
  if (!hasLive && results.length === 0) return null;

  return (
    <section className="lb-live" aria-labelledby="live-title">
      <div className="lb-head">
        <h2 id="live-title">{hasLive ? "Live now" : "Just finished"}</h2>
        {hasLive && <p>{matches.length} {matches.length === 1 ? "match" : "matches"} in play</p>}
      </div>
      {hasLive && (
        <div className="lb-duels">
          {matches.slice(0, 6).map((match) => <LiveMatchCard key={match.matchId} match={match} />)}
        </div>
      )}
      <RecentResultsTicker results={results} />
    </section>
  );
};

export default LiveMatchesPanel;
