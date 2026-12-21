import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MessageCircle, RotateCcw, Share2, Swords } from "lucide-react";
import ForfeitModal from "@/components/modals/ForfeitModal";
import ShareResultModal from "@/components/results/ShareResultModal";
import type { AiSummary, AiSummarySide } from "@/features/ai-opponents/api";
import { useAiOpponents, useAiSummary } from "@/features/ai-opponents/hooks";
import { harderOpponent, type AiMatchInfo, type RematchRequest } from "@/features/ai-opponents/session";
import { goToStandings } from "@/features/tournament/goToStandings";
import { useForfeitMatch } from "@/hooks/useChallenge";
import { useGetOrCreateConversation } from "@/hooks/useChat";
import FaceOffBoard from "./FaceOffBoard";
import FaceOffIntro from "./FaceOffIntro";
import FaceOffResults from "./FaceOffResults";
import { forgetMatch, type StoredMatch } from "./match";
import type { Log, Side } from "./rounds";
import { useFaceOff } from "./useFaceOff";
import "./faceoff.css";

/** The server's record of an AI game, in the shape the results screen reads. */
function logFrom(summary: AiSummary, ids: string[]): Log {
  const side = ({ answer, correct, seconds, points }: AiSummarySide): Side => ({ answer, correct, seconds, points });
  return Object.fromEntries(
    summary.questions.map((q) => [ids[q.number - 1], { mine: side(q.you), theirs: side(q.opponent), correctAnswer: q.correctAnswer }])
  );
}

const AiActions = ({ ai, name }: { ai: AiMatchInfo; name: string }) => {
  const navigate = useNavigate();
  const { data } = useAiOpponents();
  const harder = data?.opponents ? harderOpponent(data.opponents, ai) : null;
  const challenge = (opponentKey: string) => {
    const request: RematchRequest = { opponentKey, categoryId: ai.categoryId };
    forgetMatch();
    navigate("/lobby", { state: { aiRematch: request } });
  };
  return (
    <>
      <button type="button" className="main" onClick={() => challenge(ai.key)}>
        <RotateCcw className="w-5 h-5" />
        <span>Rematch {name}</span>
      </button>
      {harder && (
        <button type="button" onClick={() => challenge(harder.key)}>
          Challenge {harder.nickname} ({harder.levelLabel})
        </button>
      )}
    </>
  );
};

/** A head-to-head game from the first face-off to the results, against a person or an AI player. */
const FaceOffGame = ({ match }: { match: StoredMatch }) => {
  const navigate = useNavigate();
  const game = useFaceOff(match);
  const [forfeiting, setForfeiting] = useState(false);
  const [sharing, setSharing] = useState(false);
  const { mutate: forfeit } = useForfeitMatch();
  const { mutate: openChat } = useGetOrCreateConversation();

  const { player1: me, ai } = match;
  const them = match.player2!;
  const isAI = !!ai || them.isBot === true;
  const { data: summary } = useAiSummary(match.matchId, isAI && game.phase === "results");
  const log = useMemo(() => (summary ? logFrom(summary, game.questions.map((q) => q.id)) : game.log), [summary, game.questions, game.log]);

  const { tournamentId } = match;
  const leave = useCallback(() => {
    forgetMatch();
    if (tournamentId) goToStandings(navigate, tournamentId);
    else navigate("/lobby");
  }, [navigate, tournamentId]);

  // Every screen starts at its top.
  useEffect(() => {
    document.documentElement.scrollTop = 0;
  }, [game.phase]);

  if (game.phase === "intro") return <FaceOffIntro me={me} them={them} onDone={game.start} />;

  if (game.phase === "playing") {
    return (
      <>
        <FaceOffBoard game={game} me={me} them={them} isAI={isAI} onForfeit={() => setForfeiting(true)} />
        {forfeiting && (
          <ForfeitModal
            opponentName={them.name}
            onConfirm={() => forfeit(match.matchId, { onSuccess: leave, onError: leave })}
            onCancel={() => setForfeiting(false)}
          />
        )}
      </>
    );
  }

  return (
    <>
      <FaceOffResults
        me={me}
        them={them}
        scores={[game.myScore, game.theirScore]}
        won={game.won}
        seconds={game.seconds}
        leftEarly={game.leftEarly}
        questions={game.questions}
        log={log}
        theirCount={game.theirCount}
        knockout={!!tournamentId}
        actions={
          <>
            {ai && <AiActions ai={ai} name={them.name} />}
            <button type="button" className={ai ? "" : "main"} onClick={leave}>
              <Swords className="w-5 h-5" />
              {tournamentId ? "Back to tournament" : "Back to lobby"}
            </button>
            {!isAI && them.userId && (
              <button
                type="button"
                onClick={() =>
                  openChat(them.userId!, {
                    onSuccess: (res) => navigate("/chat", { state: { openConversationId: res.conversationId } }),
                  })
                }
              >
                <MessageCircle className="w-5 h-5" />
                <span>Message {them.name}</span>
              </button>
            )}
            <button type="button" onClick={() => setSharing(true)}>
              <Share2 className="w-5 h-5" />
              Share result
            </button>
          </>
        }
      />
      <ShareResultModal isOpen={sharing} onOpenChange={setSharing} playerScore={game.myScore} isVictory={game.won} />
    </>
  );
};

export default FaceOffGame;
