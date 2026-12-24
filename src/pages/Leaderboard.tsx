import { useMemo, useState } from "react";
import { useGlobalLeaderboard, useLobbyLeaderboard, useTournamentLeaderboard } from "@/hooks/useLeaderboard";
import { useQuizProfileStore } from "@/store/quizProfileStore";
import { getMyUserId } from "@/lib/auth/currentUser";
import EmptyState from "@/features/lobby/EmptyState";
import Podium from "@/features/leaderboard/Podium";
import MyPlace from "@/features/leaderboard/MyPlace";
import RankTable from "@/features/leaderboard/RankTable";
import {
  COLUMNS, TABS, climbFrom, fromMatches, fromOverall, fromTournaments, type BoardTab,
} from "@/features/leaderboard/rows";
import { useClubsOf } from "@/features/clubs/useClubs";
import "@/features/lobby/lobby.css";
import "@/features/leaderboard/board.css";

const STEP = 10;

const Leaderboard = () => {
  const [tab, setTab] = useState<BoardTab>("overall");
  const [shown, setShown] = useState(STEP);
  const myId = useMemo(getMyUserId, []);
  const profile = useQuizProfileStore((s) => s.profile);

  const overall = useGlobalLeaderboard();
  const matches = useLobbyLeaderboard();
  const tournaments = useTournamentLeaderboard();
  const query = tab === "overall" ? overall : tab === "matches" ? matches : tournaments;

  const lists = useMemo(() => ({
    overall: (overall.data?.rankings ?? []).map(fromOverall),
    matches: (matches.data?.rankings ?? []).map(fromMatches),
    tournaments: (tournaments.data?.rankings ?? []).map(fromTournaments),
  }), [overall.data, matches.data, tournaments.data]);
  const aroundRaw = useMemo(() => (overall.data?.around ?? []).map(fromOverall), [overall.data]);

  // Morgan clubs of everyone on the board, in one request.
  const clubOf = useClubsOf([...lists.overall, ...lists.matches, ...lists.tournaments, ...aroundRaw].map((r) => r.userId));
  const withClub = <T extends { userId: number }>(r: T) => ({ ...r, club: clubOf(r.userId) });
  const around = aroundRaw.map(withClub);

  const rows = lists[tab].map(withClub);
  const top3 = lists.overall.slice(0, 3).map(withClub);
  const pick = (next: BoardTab) => {
    setTab(next);
    setShown(STEP);
  };

  return (
    <main className="lb lb-main lbd">
      <div className="lb-in">
        <div className="lbd-title">
          <h1>Leaderboard</h1>
          <p>Ranked by Morgan Points won</p>
        </div>

        {top3.length === 3 && <Podium rows={top3} />}

        {overall.data && (
          <MyPlace
            name={profile?.nickname || "You"}
            avatar={profile?.avatarUrl}
            rank={overall.data.userRank ?? null}
            totalPlayers={overall.data.totalPlayers ?? 0}
            climb={climbFrom(around, myId)}
          />
        )}

        <div className="lb-tabs">
          <div role="tablist" aria-label="Leaderboard">
            {TABS.map((t) => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => pick(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
          <span className="lbd-why">AI games never count here</span>
        </div>

        {query.isLoading ? (
          <div className="lbd-table" aria-busy="true" aria-label="Loading the leaderboard">
            {Array.from({ length: 8 }, (_, i) => <div key={i} className="lbd-ghost" />)}
          </div>
        ) : query.isError ? (
          <EmptyState
            title="The leaderboard didn't load"
            action={<button className="lb-btn" onClick={() => query.refetch()}>Try again</button>}
          >
            Check your connection and try again.
          </EmptyState>
        ) : rows.length === 0 ? (
          <EmptyState title={tab === "tournaments" ? "No tournaments finished yet" : "Nobody is on the board yet"}>
            {tab === "tournaments"
              ? "Win a tournament and your name goes up here first."
              : "Win a match with Morgan Points on it and your name goes up here first."}
          </EmptyState>
        ) : (
          <>
            <RankTable columns={COLUMNS[tab]} rows={rows.slice(0, shown)} around={tab === "overall" ? around : []} myId={myId} />
            {rows.length > shown && (
              <div className="lbd-more">
                <button className="lb-btn" onClick={() => setShown((n) => n + STEP)}>Show more players</button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
};

export default Leaderboard;
