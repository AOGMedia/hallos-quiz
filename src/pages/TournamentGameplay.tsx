import { useMemo, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { goToStandings } from "@/features/tournament/goToStandings";
import End from "@/features/tournament/play/End";
import RoundPlay, { type LastRound } from "@/features/tournament/play/RoundPlay";
import { readBye, readRound } from "@/features/tournament/play/stored";
import "@/features/lobby/lobby.css";
import "@/features/shared/shared.css";
import "@/features/tournament/tournament.css";

/** /tournament/play: the round TournamentWatcher left for us, or the free pass past it. */
const TournamentGameplay = () => {
  const navigate = useNavigate();
  // The next round is announced while this screen is still open, so look again every time we are sent here.
  const { key } = useLocation();
  const { round, bye } = useMemo(() => ({ round: readRound(), bye: readBye() }), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const [last, setLast] = useState<LastRound>();

  if (round) return <RoundPlay key={`${round.tournamentId}:${round.roundNumber}`} round={round} last={last} onOver={setLast} />;
  if (!bye) return <Navigate to="/tournament" replace />;
  return (
    <End kind="knockout" title="You go straight through" action="See the standings" onAction={() => goToStandings(navigate, bye.tournamentId)}>
      <p>Round {bye.roundNumber} has an odd number of players, so you skip it and play in round {bye.roundNumber + 1}. We'll take you in when it starts.</p>
    </End>
  );
};

export default TournamentGameplay;
