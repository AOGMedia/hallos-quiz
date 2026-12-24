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
import { useClimb, useLooksOf } from "@/features/climb/useClimb";
import FaceOffResults from "./FaceOffResults";
import ClimbGain from "@/features/climb/ClimbGain";
import { forgetMatch, type StoredMatch } from "./match";
import type { Log, Side } from "./rounds";
import { useFaceOff } from "./useFaceOff";
import { useReactions } from "@/features/climb/play/useReactions";
import { getMyUserId } from "@/lib/auth/currentUser";
import "./faceoff.css";

/** The server's record of an AI game, in the shape the results screen reads. */
function logFrom(summary: AiSummary, ids: string[]): Log {
  const side = ({ answer, correct, seconds, points }: AiSummarySide): Side => ({ answer, correct, seconds, points });
  return Object.fromEntries(
    summary.questions.map((q) => [ids[q.number - 1], { mine: side(q.you), theirs: side(q.opponent), correctAnswer: q.correctAnswer }])
  );
}

const LADDER = ["zara", "kemi", "tunde", "leo", "chidi", "sage"];

/** After a way to play: the next ladder step, another try at the boss, or the same way again. */
const ModeActions = ({ ai, won }: { ai: AiMatchInfo & { mode: NonNullable<AiMatchInfo["mode"]> }; won: boolean | null }) => {
  const navigate = useNavigate();
  const { data: opponents } = useAiOpponents();
  const order = useClimb().data?.play?.ladder.order ?? LADDER;
  const { mode } = ai;
  if (won === null) return null;
  const go = (opponentKey: string) => {
    // Category roulette picks its own; the others keep this game's category.
    const request: RematchRequest = { opponentKey, categoryId: ai.categoryId || undefined, mode: mode.id, modeName: mode.name };
    forgetMatch();
    navigate("/lobby", { state: { aiRematch: request } });
  };
  const nameOf = (key: string) => opponents?.opponents.find((o) => o.key === key)?.nickname ?? "the next player";
  if (mode.id === "boss") {
    return won ? (
      <button type="button" className="main" onClick={() => { forgetMatch(); navigate("/missions?tab=album"); }}>
        <span>See your boss card</span>
      </button>
    ) : (
      <button type="button" className="main" onClick={() => go(ai.key)}>
        <RotateCcw className="w-5 h-5" />
        <span>Try the boss again</span>
      </button>
    );
  }
  if (mode.id === "ladder") {
    const step = mode.step ?? 1; // this game's step, from 1
    const top = won && step >= (mode.of ?? order.length);
    const next = won && !top ? order[step] : order[0];
    return (
      <button type="button" className="main" onClick={() => go(next)}>
        <RotateCcw className="w-5 h-5" />
        <span>{won && !top ? `Next step: ${nameOf(next)}` : "Climb again"}</span>
      </button>
    );
  }
  return (
    <button type="button" className="main" onClick={() => go(ai.key)}>
      <RotateCcw className="w-5 h-5" />
      <span>Play {mode.name} again</span>
    </button>
  );
};

const AiActions = ({ ai, name, won }: { ai: AiMatchInfo; name: string; won: boolean | null }) => {
  const navigate = useNavigate();
  const { data } = useAiOpponents();
  const harder = data?.opponents ? harderOpponent(data.opponents, ai) : null;
  if (ai.mode) return <ModeActions ai={ai as AiMatchInfo & { mode: NonNullable<AiMatchInfo["mode"]> }} won={won} />;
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
  // Album looks: decoration only, never part of the game. Missing looks leave the screens as they were.
  const climb = useClimb().data;
  const myLook = climb?.collection?.look ?? null;
  // Quick reactions: on when the server's ways to play are, never in a tournament.
  const words = (!match.tournamentId && climb?.play?.words) || [];
  const reactions = useReactions(match.matchId, useMemo(getMyUserId, []), words);
  const theirLook = useLooksOf(isAI ? [] : [them.userId]);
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

  if (game.phase === "intro") return <FaceOffIntro me={me} them={them} onDone={game.start} myLook={myLook} theirLook={isAI ? null : theirLook(them.userId)} type={game.mode?.id} />;

  if (game.phase === "playing") {
    return (
      <>
        <FaceOffBoard
          game={game}
          me={me}
          them={them}
          isAI={isAI}
          board={myLook?.board}
          onForfeit={() => setForfeiting(true)}
          reactions={words.length ? { words, ...reactions } : undefined}
        />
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
        mode={game.mode?.id}
        extra={!game.leftEarly ? <ClimbGain matchId={match.matchId} ready={game.won !== null} /> : null}
        actions={
          <>
            {ai && <AiActions ai={ai} name={them.name} won={game.won} />}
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
