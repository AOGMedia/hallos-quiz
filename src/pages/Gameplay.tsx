import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import FaceOffGame from "@/features/face-off/FaceOffGame";
import { forgetMatch, isOver, readMatch } from "@/features/face-off/match";
import TournamentMatch from "./TournamentMatch";

const GIVE_UP_MS = 10000;

/** Nothing to play: say so, and go back to the lobby by ourselves if the player doesn't. */
const NoMatch = () => {
  const navigate = useNavigate();
  const leave = () => {
    forgetMatch();
    navigate("/lobby", { replace: true });
  };
  useEffect(() => {
    const timer = setTimeout(leave, GIVE_UP_MS);
    return () => clearTimeout(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 px-8 text-center">
      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      <p className="text-sm text-muted-foreground">Loading match</p>
      <p className="text-xs text-muted-foreground">If it doesn't start in 10 seconds, we'll take you back to the lobby.</p>
      <button onClick={leave} className="btn-ghost text-sm">Back to lobby</button>
    </div>
  );
};

/** /game: the match the lobby, an AI challenge or a tournament left in sessionStorage. */
const Gameplay = () => {
  const navigate = useNavigate();
  const [match] = useState(readMatch);
  const isTournament = !!(match as { tournamentId?: string } | null)?.tournamentId;
  // Over, but we never learned how: there is nothing to show.
  const stale = !match || (!isTournament && isOver() && !match.finalScores);

  useEffect(() => {
    if (!stale) return;
    forgetMatch();
    navigate("/lobby", { replace: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (stale) return null;
  if (isTournament) return <TournamentMatch />;
  // Only ever played against someone we can name, with questions to answer.
  if (!match.matchId || !match.questions?.length || !((match.player2?.userId ?? 0) > 0)) return <NoMatch />;
  return <FaceOffGame match={match} />;
};

export default Gameplay;
