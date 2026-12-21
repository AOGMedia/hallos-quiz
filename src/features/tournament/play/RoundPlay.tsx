import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { avatars } from "@/data/gameData";
import { sounds } from "@/features/face-off/sounds";
import { useForfeitTournament, useTournamentDetail, useTournamentLeaderboard } from "@/hooks/useTournament";
import { getMyUserId } from "@/lib/auth/currentUser";
import type { RoundResultEntry } from "@/lib/socket/events";
import { leaveTournament } from "@/lib/socket/tournamentEmitters";
import { useQuizProfileStore } from "@/store/quizProfileStore";
import { ordinal, placed } from "../facts";
import { goToStandings } from "../goToStandings";
import RoundRows from "../RoundRows";
import End from "./End";
import LeaveRound from "./LeaveRound";
import NextRound from "./NextRound";
import RoundBoard from "./RoundBoard";
import { forgetRound, type StoredRound } from "./stored";
import { useRound } from "./useRound";

export interface LastRound {
  tournamentId: string;
  text: string;
}

/** The round's results, with the names that go with them. */
const Results = ({ id, results }: { id: string; results: RoundResultEntry[] }) => {
  const { data } = useTournamentLeaderboard(id);
  return results.length > 0 ? <RoundRows results={results} people={data?.participants ?? []} myId={getMyUserId()} /> : null;
};

interface RoundPlayProps {
  round: StoredRound;
  last?: LastRound;
  onOver: (last: LastRound) => void;
}

/** One round, from its first question to its results. */
const RoundPlay = ({ round, last, onOver }: RoundPlayProps) => {
  const { tournamentId, roundNumber, format } = round;
  const navigate = useNavigate();
  const game = useRound(round);
  const { data: detail } = useTournamentDetail(tournamentId);
  const { mutate: forfeit, isPending } = useForfeitTournament();
  const profile = useQuizProfileStore((s) => s.profile);
  const [leaving, setLeaving] = useState(false);

  const { phase, score, results } = game;
  const place = placed(results).find((r) => r.userId === getMyUserId())?.rank ?? null;

  const told = useRef(false);
  useEffect(() => {
    if (phase === "out") return sounds.lose();
    if (phase !== "over" || told.current) return;
    told.current = true;
    if (place !== null && place <= 3) sounds.win();
    else sounds.land();
    // The next round can start at once, so it carries this with it.
    if (place !== null) onOver({ tournamentId, text: `Round ${roundNumber}: you came ${ordinal(place)}` });
  }, [phase, place]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Still in it: the room stays joined, so the next round finds us wherever we are. */
  const standings = () => {
    forgetRound();
    goToStandings(navigate, tournamentId);
  };
  /** Out for good: a later round must not pull us back in. */
  const drop = () => {
    leaveTournament(tournamentId);
    forgetRound();
    sessionStorage.removeItem("currentTournamentId");
  };

  if (phase === "out") {
    return (
      <End kind={format} title={`You're out in round ${roundNumber}`} action="See who wins" onAction={() => { drop(); goToStandings(navigate, tournamentId); }}>
        <p>You scored {score}{format === "battle_royale" ? ", and the lowest scorers drop out each round" : ""}. Good run.</p>
      </End>
    );
  }
  if (phase === "over") {
    return (
      <End title={`Round ${roundNumber} is over`} action="See the standings" onAction={standings}>
        <div className="duo">
          {place !== null && <p><b className="lb-num">{ordinal(place)}</b>this round</p>}
          <p><b className="lb-num">{score}</b>your score</p>
        </div>
        {game.nextAt && <NextRound round={roundNumber + 1} at={game.nextAt} />}
        <Results id={tournamentId} results={results} />
      </End>
    );
  }
  if (phase === "waiting") {
    return (
      <End kind={format} title={`All done. You scored ${score}`} action="See the standings" onAction={standings}>
        <p>Some players are still answering. We'll show the results as soon as they finish.</p>
      </End>
    );
  }
  if (game.loading) {
    return (
      <main className="lb tr tr-full">
        <div className="tr-end" role="status"><span className="tr-loading" aria-hidden="true"><i /><i /><i /></span><p>Getting your round</p></div>
      </main>
    );
  }

  return (
    <>
      <RoundBoard
        game={game}
        round={round}
        totalRounds={detail?.tournament.totalRounds}
        me={{ name: profile?.nickname || "You", avatar: profile?.avatarUrl || avatars[0] }}
        before={last?.tournamentId === tournamentId ? last.text : undefined}
        onLeave={() => setLeaving(true)}
      />
      {leaving && (
        <LeaveRound
          busy={isPending}
          onClose={() => setLeaving(false)}
          onLeave={() => forfeit(tournamentId, { onSettled: () => { drop(); navigate("/tournament"); } })}
        />
      )}
    </>
  );
};

export default RoundPlay;
