import { useCallback, useEffect, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import FaceOffGame from "@/features/face-off/FaceOffGame";
import { forgetMatch, isOver, readMatch } from "@/features/face-off/match";

const GIVE_UP_MS = 10000;

/** Nothing to play: say so, and go back by ourselves if the player doesn't. */
const NoMatch = ({ home }: { home: string }) => {
  const navigate = useNavigate();
  const place = home === "/lobby" ? "lobby" : "tournament";
  const leave = useCallback(() => {
    forgetMatch();
    navigate(home, { replace: true });
  }, [navigate, home]);
  useEffect(() => {
    const timer = setTimeout(leave, GIVE_UP_MS);
    return () => clearTimeout(timer);
  }, [leave]);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 px-8 text-center">
      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      <p className="text-sm text-muted-foreground">Loading match</p>
      <p className="text-xs text-muted-foreground">If it doesn't start in 10 seconds, we'll take you back to the {place}.</p>
      <button onClick={leave} className="btn-ghost text-sm">Back to {place}</button>
    </div>
  );
};

/** /game: the match the lobby, an AI challenge or a tournament left in sessionStorage. */
const Gameplay = () => {
  const navigate = useNavigate();
  // A tournament's next match can be announced while this screen is still open, so look again every time we are sent here.
  const { key } = useLocation();
  const match = useMemo(readMatch, [key]);
  const home = match?.tournamentId ? "/tournament" : "/lobby";
  // Over, but we never learned how: there is nothing to show.
  const stale = useMemo(() => !match || (isOver() && !match.finalScores), [match]);

  useEffect(() => {
    if (!stale) return;
    forgetMatch();
    navigate(home, { replace: true });
  }, [stale]); // eslint-disable-line react-hooks/exhaustive-deps

  if (stale || !match) return null;
  // Only ever played against someone we can name, with questions to answer.
  if (!match.matchId || !match.questions?.length || !((match.player2?.userId ?? 0) > 0)) return <NoMatch home={home} />;
  return <FaceOffGame key={match.matchId} match={match} />;
};

export default Gameplay;
