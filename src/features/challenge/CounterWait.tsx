import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import ChallengeStatusModal from "@/components/modals/ChallengeStatusModal";
import { useMyClub, useClubsOf } from "@/features/clubs/useClubs";
import { myPlayer } from "@/features/invite/enterMatch";
import { useActiveMatch, useCancelChallenge } from "@/hooks/useChallenge";
import { CHUTA_KEYS } from "@/hooks/useChutaWallet";
import { getMyUserId } from "@/lib/auth/currentUser";
import { soundEngine } from "@/lib/soundEngine";
import { joinMatch } from "@/lib/socket/emitters";
import {
  onChallengeDeclinedScoped,
  onChallengeSeenScoped,
  onChallengeTimeoutScoped,
  type ChallengeAcceptedPayload,
} from "@/lib/socket/events";
import { getSocket } from "@/lib/socket/socket";

export interface CounterSent {
  counterId: string;
  opponent: { userId: number; nickname: string; avatarUrl: string };
  categoryName: string;
  amount: number;
}

type Stage = "waiting" | "rejected" | "timeout" | "accepted";

/**
 * After a counter-offer: wait for the other player's answer, like the lobby
 * does after sending a challenge. It used to just close, so when they accepted
 * the new points the game started without us, and a "no" was never shown.
 */
const CounterWait = ({ sent, onDone }: { sent: CounterSent; onDone: () => void }) => {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [stage, setStage] = useState<Stage>("waiting");
  const [seen, setSeen] = useState(false);
  const started = useRef(false);
  const { mutate: cancel } = useCancelChallenge();
  const myClub = useMyClub().data?.club ?? null;
  const clubOf = useClubsOf([sent.opponent.userId]);
  const { data: activeMatch } = useActiveMatch({ enabled: stage === "waiting", waitingFor: sent.counterId });
  const me = myPlayer();

  const refreshBalance = () => qc.invalidateQueries({ queryKey: CHUTA_KEYS.balance });
  // Our new points are held now: show the lower balance.
  useEffect(() => { refreshBalance(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const start = (matchId: string, opponent: CounterSent["opponent"], questions: unknown[]) => {
    if (started.current) return;
    started.current = true;
    soundEngine.play("start_challenge");
    setStage("accepted");
    sessionStorage.removeItem("matchEnded");
    sessionStorage.setItem("currentMatch", JSON.stringify({
      matchId,
      player1: { name: me.name, avatar: me.avatar },
      player2: { userId: opponent.userId, name: opponent.nickname, avatar: opponent.avatarUrl },
      questions,
      challengerId: getMyUserId(),
    }));
    // Join the match room straight away so no opponent_progress is missed.
    joinMatch(matchId);
    window.setTimeout(() => { onDone(); navigate("/game"); }, 800);
  };
  const startRef = useRef(start);
  startRef.current = start;

  useEffect(() => {
    const mine = (id: string) => id === sent.counterId;
    const onAccepted = (p: ChallengeAcceptedPayload) => {
      if (p.tournamentId || !mine(p.challengeId)) return;
      startRef.current(p.matchId, p.opponent, p.questions);
    };
    const socket = getSocket();
    socket.on("challenge_accepted", onAccepted);
    const offDeclined = onChallengeDeclinedScoped((p) => {
      if (!mine(p.challengeId) || started.current) return;
      setStage("rejected");
      refreshBalance();
    });
    const offTimeout = onChallengeTimeoutScoped((p) => {
      if (!mine(p.challengeId) || started.current) return;
      setStage("timeout");
      refreshBalance();
    });
    const offSeen = onChallengeSeenScoped((p) => { if (mine(p.challengeId)) setSeen(true); });
    return () => {
      socket.off("challenge_accepted", onAccepted);
      offDeclined();
      offTimeout();
      offSeen();
    };
  }, [sent.counterId]); // eslint-disable-line react-hooks/exhaustive-deps

  // If the "accepted" message was missed, the regular check still starts the game.
  useEffect(() => {
    const match = activeMatch?.match;
    if (stage !== "waiting" || !match || match.matchId !== sent.counterId) return;
    if (!match.questions?.length || !match.opponent?.userId) return;
    start(match.matchId, match.opponent, match.questions);
  }, [activeMatch, stage, sent.counterId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Withdraw it (our points come back). Harmless if it already ended.
  const withdraw = () => {
    cancel(sent.counterId, { onSettled: refreshBalance });
    onDone();
  };

  return (
    <ChallengeStatusModal
      type={stage}
      player={{ name: sent.opponent.nickname, avatar: sent.opponent.avatarUrl }}
      challenger={{ name: me.name, avatar: me.avatar }}
      meClub={myClub}
      opponentClub={clubOf(sent.opponent.userId)}
      categories={[sent.categoryName]}
      wagerAmount={sent.amount}
      seen={seen}
      onClose={withdraw}
      onCancel={withdraw}
      onBackToLobby={onDone}
      onTimeout={() => setStage("timeout")}
    />
  );
};

export default CounterWait;
