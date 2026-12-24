import { useState } from "react";
import { RefreshCw, AlertCircle } from "lucide-react";
import EmptyState from "@/features/lobby/EmptyState";
import ChallengeCard from "./ChallengeCard";
import { useChallenges, useAcceptChallenge, useDeclineChallenge } from "@/hooks/useChallenge";
import type { Challenge } from "@/lib/api/lobby";
import { useQueryClient } from "@tanstack/react-query";
import { useChutaWalletStore } from "@/store/chutaWalletStore";

const WAGER_FILTERS = ["All", "Up to 100 MP", "101 to 300 MP", "Over 300 MP"] as const;
type WagerFilter = (typeof WAGER_FILTERS)[number];

function filterByWager(challenges: Challenge[], filter: WagerFilter): Challenge[] {
  switch (filter) {
    case "Up to 100 MP": return challenges.filter((c) => c.wagerAmount <= 100);
    case "101 to 300 MP": return challenges.filter((c) => c.wagerAmount > 100 && c.wagerAmount <= 300);
    case "Over 300 MP": return challenges.filter((c) => c.wagerAmount > 300);
    default: return challenges;
  }
}

interface ChallengeBoardTabProps {
  onAccept: (challengeId: string, matchId: string, challenger?: { userId: number; nickname: string; avatarUrl: string }, questions?: import('@/lib/api/lobby').MatchQuestion[], mode?: import('@/lib/api/lobby').AcceptChallengeResponse['mode']) => void;
}

const ChallengeBoardTab = ({ onAccept }: ChallengeBoardTabProps) => {
  const [activeFilter, setActiveFilter] = useState<WagerFilter>("All");
  const [acceptError, setAcceptError] = useState<string | null>(null);
  const qc = useQueryClient();

  const { data, isLoading, isError, isFetching, refetch } = useChallenges({ status: "pending" });
  const { mutate: accept, isPending: isAccepting, variables: acceptingId } = useAcceptChallenge();
  const { mutate: decline, isPending: isDeclining, variables: decliningId } = useDeclineChallenge();
  const balance = useChutaWalletStore((s) => s.balance);

  const challenges = data?.challenges ?? [];
  const filtered = filterByWager(challenges, activeFilter);

  const handleAccept = (challengeId: string) => {
    setAcceptError(null);
    accept(challengeId, {
      onSuccess: (res) => {
        if (res.success) {
          onAccept(challengeId, res.matchId, res.challenger, res.questions, res.mode);
        }
      },
      onError: (err) => setAcceptError((err as Error).message ?? "Failed to accept challenge"),
    });
  };

  const handleDecline = (challengeId: string) => {
    decline(challengeId, {
      onError: (err) => setAcceptError((err as Error).message ?? "Failed to decline challenge"),
    });
  };

  return (
    <section aria-label="Open challenges">
      <div className="lb-filters">
        <div className="lb-chips">
          {WAGER_FILTERS.map((f) => (
            <button key={f} className="lb-chip" aria-pressed={activeFilter === f} onClick={() => setActiveFilter(f)}>{f}</button>
          ))}
        </div>
        <button className="lb-icon" onClick={() => qc.invalidateQueries({ queryKey: ["lobby", "challenges"] })} aria-label="Refresh challenges">
          <RefreshCw className={`w-5 h-5 ${isFetching ? "animate-spin" : ""}`} />
        </button>
      </div>

      {acceptError && (
        <p className="lb-oops mb-4" role="alert"><AlertCircle className="w-4 h-4" /> {acceptError}</p>
      )}

      {isLoading ? (
        <div className="lb-board" aria-label="Loading challenges">
          {[0, 1, 2].map((i) => <div key={i} className="lb-ghost wide" />)}
        </div>
      ) : isError ? (
        <EmptyState title="Challenges didn't load" action={<button className="lb-btn main" onClick={() => refetch()}>Try again</button>}>
          Check your connection, then try again.
        </EmptyState>
      ) : filtered.length === 0 ? (
        <EmptyState title={challenges.length ? "Nothing for this amount" : "No open challenges"}>
          {challenges.length ? "Pick another amount to see the rest." : "When someone puts up a challenge, it shows here. You can also challenge a player yourself."}
        </EmptyState>
      ) : (
        <div className="lb-board">
          {filtered.map((challenge) => (
            <ChallengeCard
              key={challenge.id}
              challenge={challenge}
              onAccept={handleAccept}
              onDecline={handleDecline}
              isAccepting={isAccepting && acceptingId === challenge.id}
              isDeclining={isDeclining && decliningId === challenge.id}
              busy={isAccepting || isDeclining}
              userBalance={balance}
            />
          ))}
        </div>
      )}
    </section>
  );
};

export default ChallengeBoardTab;
