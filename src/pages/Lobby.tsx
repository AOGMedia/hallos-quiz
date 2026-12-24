"use client";
import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate, useOutletContext } from "react-router-dom";
import { Search, UserPlus } from "lucide-react";
import LobbyPlayerCard from "@/components/lobby/LobbyPlayerCard";
import ChallengeModal from "@/components/modals/ChallengeModal";
import ChallengeStatusModal from "@/components/modals/ChallengeStatusModal";
import { TYPES } from "@/features/game-types/model";
import ChallengeBoardTab from "@/components/lobby/ChallengeBoardTab";
import LiveMatchesPanel from "@/components/lobby/LiveMatchesPanel";
import InviteSheet from "@/features/invite/InviteSheet";
import { soundEngine } from "@/lib/soundEngine";
import { useLobbyPlayers } from "@/hooks/useLobbyPlayers";
import { useCreateChallenge, useAcceptChallenge, useDeclineChallenge, useCancelChallenge, useActiveMatch, useChallenges } from "@/hooks/useChallenge";
import { useGetOrCreateConversation } from "@/hooks/useChat";
import type { LobbyPlayer } from "@/lib/api/lobby";
import { getSocket } from "@/lib/socket/socket";
import {
  onChallengeDeclinedScoped,
  onChallengeTimeoutScoped,
  onChallengeCounterScoped,
  onChallengeSeenScoped,
  onChallengeClosedScoped,
  onChallengeCancelledScoped,
  type ChallengeAcceptedPayload,
} from "@/lib/socket/events";
import { joinMatch, sayChallengeSeen } from "@/lib/socket/emitters";
import { useQueryClient } from "@tanstack/react-query";
import { CHUTA_KEYS } from "@/hooks/useChutaWallet";
import { useLobbyHandles } from "@/features/challenge/lobbyHandles";
import AiOpponentsSection from "@/features/ai-opponents/AiOpponentsSection";
import AiStartModal from "@/features/ai-opponents/AiStartModal";
import { useAiOpponents } from "@/features/ai-opponents/hooks";
import type { AiOpponent } from "@/features/ai-opponents/api";
import type { RematchRequest } from "@/features/ai-opponents/session";
import Stage, { type Rival } from "@/features/lobby/Stage";
import EmptyState from "@/features/lobby/EmptyState";
import { record } from "@/features/lobby/record";
import { sounds } from "@/features/face-off/sounds";
import { useQuizProfileStore } from "@/store/quizProfileStore";
import ClubStrip from "@/features/clubs/ClubStrip";
import Plates from "@/features/climb/Plates";
import PlaySection from "@/features/climb/play/PlaySection";
import type { AiModeId } from "@/features/ai-opponents/api";
import ClubSheet from "@/features/clubs/ClubSheet";
import { useClubsOf, useMyClub } from "@/features/clubs/useClubs";
import { useClimb, useLooksOf } from "@/features/climb/useClimb";
import "@/features/lobby/lobby.css";

type ModalState =
  | "none" | "challenge" | "confirm" | "waiting"
  | "timeout" | "rejected" | "accepted" | "counter";

interface OutletCtx {
  userProfile: { nickname: string; avatar: string };
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
}

const Lobby = () => {
  const navigate = useNavigate();
  const { userProfile, searchQuery = "", onSearchChange } = useOutletContext<OutletCtx>();

  const [lobbyTab, setLobbyTab] = useState<"players" | "challenges">("players");
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [page, setPage] = useState(1);
  const [modalState, setModalState] = useState<ModalState>("none");
  const [selectedPlayer, setSelectedPlayer] = useState<LobbyPlayer | null>(null);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [wagerAmount, setWagerAmount] = useState(0);
  // A type of game picked in the challenge window (features/game-types); null for a normal game.
  const [gameType, setGameType] = useState<import("@/features/game-types/model").TypeId | null>(null);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [challengeError, setChallengeError] = useState<string | null>(null);
  const [counterOffer, setCounterOffer] = useState<{ amount: number; opponentNickname: string; challengeId: string } | null>(null);
  const activeChallengeIdRef = useRef<string | null>(null);
  // The player we challenged has it on their screen.
  const [seen, setSeen] = useState(false);
  const seenIds = useRef(new Set<string>());
  // Their "accepted" can beat our own request back: held until we know our challenge id.
  const earlyAccept = useRef<ChallengeAcceptedPayload | null>(null);
  const startAccepted = useRef<(payload: ChallengeAcceptedPayload) => void>(() => {});
  const waitingRef = useRef(false);
  useEffect(() => { waitingRef.current = modalState === "waiting"; }, [modalState]);
  // The counter-offer on screen, and whether we're accepting it right now.
  const counterShown = useRef<string | null>(null);
  const acceptingCounter = useRef(false);
  useEffect(() => { counterShown.current = modalState === "counter" ? counterOffer?.challengeId ?? null : null; }, [modalState, counterOffer]);

  // AI players: who the player picked, and (for a rematch) the category to start straight away.
  const location = useLocation();
  const { data: aiData } = useAiOpponents();
  const aiEnabled = !!aiData?.enabled && aiData.opponents.length > 0;
  const [aiTarget, setAiTarget] = useState<{ opponent: AiOpponent; categoryId?: string; mode?: { id: AiModeId; name: string } } | null>(null);

  // "Rematch" and "Try a harder AI" on the results screen land here with the request in history state.
  useEffect(() => {
    const rematch = (location.state as { aiRematch?: RematchRequest } | null)?.aiRematch;
    if (!rematch || !aiData) return;
    navigate(location.pathname, { replace: true, state: null }); // once only, not again on back or refresh
    const opponent = aiData.opponents.find((o) => o.key === rematch.opponentKey);
    const mode = rematch.mode ? { id: rematch.mode, name: rematch.modeName ?? "" } : undefined;
    if (opponent) setAiTarget({ opponent, categoryId: rematch.categoryId, mode });
  }, [location.state, location.pathname, aiData, navigate]);

  // "Challenge" on the message that a friend joined lands here with who to challenge.
  useEffect(() => {
    const friend = (location.state as { challenge?: Pick<LobbyPlayer, "userId" | "nickname" | "avatarUrl"> } | null)?.challenge;
    if (!friend) return;
    navigate(location.pathname, { replace: true, state: null });
    if (modalState !== "none") return; // already busy with another challenge
    setSelectedPlayer({ ...friend, wins: 0, losses: 0, winRate: 0 });
    setModalState("challenge");
    soundEngine.startBellLoop();
  }, [location.state, location.pathname, modalState, navigate]);

  const { data, isLoading } = useLobbyPlayers(page);
  const { mutate: createChallenge, isPending: isCreatingChallenge } = useCreateChallenge();
  const { mutate: acceptCounterChallenge } = useAcceptChallenge();
  const { mutate: declineCounterChallenge } = useDeclineChallenge();
  const { mutate: cancelChallenge } = useCancelChallenge();
  const qc = useQueryClient();
  const qcRef = useRef(qc);

  // Enable polling for active match ONLY when in waiting state (challenger waiting for opponent)
  const isPollingForMatch = modalState === "waiting";
  const { data: activeMatchData } = useActiveMatch({ enabled: isPollingForMatch, waitingFor: challengeId });

  // Clean stale match data on Lobby mount — prevents zombie redirects
  useEffect(() => {
    sessionStorage.removeItem("currentMatch");
    sessionStorage.removeItem("matchEnded");
  }, []);
  // Leaving the lobby: its window is gone, so the incoming pop-up shows everything again.
  useEffect(() => () => useLobbyHandles.getState().clear(), []);

  // Listen for challenge lifecycle socket events
  // Use refs for callbacks so we don't need to re-register on every render
  const navigateRef = useRef(navigate);
  useEffect(() => { navigateRef.current = navigate; }, [navigate]);

  useEffect(() => {
    const getMyId = () => {
      try {
        const token = sessionStorage.getItem("auth_token");
        if (!token) return null;
        return Number(JSON.parse(atob(token.split(".")[1]))?.id);
      } catch { return null; }
    };

    const handleChallengeAccepted = (payload: import("@/lib/socket/events").ChallengeAcceptedPayload) => {
      // Tournament knockout pairings are handled globally by TournamentWatcher
      // (it needs to whisk the user into /game no matter which page they're
      // on, not just while Lobby happens to be mounted).
      if (payload.tournamentId) return;
      // Only OUR challenge, accepted, opens a game. Anything else (an old message
      // replayed after a reconnect, a game started from an invite) used to pull
      // the player into a game they never saw accepted.
      const waitingFor = activeChallengeIdRef.current;
      if (!waitingFor) {
        if (waitingRef.current) earlyAccept.current = payload;
        return;
      }
      if (waitingFor !== payload.challengeId) return;
      startAccepted.current(payload);
    };
    startAccepted.current = (payload: import("@/lib/socket/events").ChallengeAcceptedPayload) => {
      soundEngine.stopBellLoop();
      soundEngine.play("start_challenge");
      setModalState("accepted");
      const stored = sessionStorage.getItem("userProfile");
      const me = stored ? JSON.parse(stored) : { nickname: "You", avatar: "" };
      sessionStorage.removeItem("matchEnded");
      sessionStorage.setItem("currentMatch", JSON.stringify({
        matchId: payload.matchId,
        player1: { name: me.nickname, avatar: me.avatar },
        player2: { userId: payload.opponent.userId, name: payload.opponent.nickname, avatar: payload.opponent.avatarUrl },
        questions: payload.questions,
        challengerId: getMyId(),
        ...(payload.mode ? { mode: payload.mode } : {}),
      }));
      // Join match room immediately so we don't miss opponent_progress events
      joinMatch(payload.matchId);
      setTimeout(() => navigateRef.current("/game"), 800);
    };

    // Scoped subscriptions, bound once. These previously used the by-name
    // helpers and were re-registered inside a `connect` handler, which meant
    // a decline/timeout/counter arriving mid-teardown was dropped and the
    // challenger's modal never updated — they sat on "waiting" forever.
    // Socket.IO keeps client listeners across reconnects, so there is nothing
    // to re-register: binding once is both sufficient and race-free.
    const handleDeclined = (payload: import("@/lib/socket/events").ChallengeDeclinedPayload) => {
      if (activeChallengeIdRef.current && activeChallengeIdRef.current !== payload.challengeId) return;
      soundEngine.stopBellLoop();
      setModalState("rejected");
    };

    const handleTimeout = (payload: import("@/lib/socket/events").ChallengeTimeoutPayload) => {
      if (activeChallengeIdRef.current && activeChallengeIdRef.current !== payload.challengeId) return;
      soundEngine.stopBellLoop();
      setModalState("timeout");
    };

    const handleCounter = (payload: import("@/lib/socket/events").ChallengeCounterPayload) => {
      // A counter-offer is a new challenge with its own id: it answers ours,
      // named in originalChallengeId. Matching only on its new id dropped every one.
      const active = activeChallengeIdRef.current;
      if (active && active !== payload.challengeId && active !== payload.originalChallengeId) return;
      // From here on we wait on the counter: its accept, decline and timeout.
      activeChallengeIdRef.current = payload.challengeId;
      useLobbyHandles.getState().add(payload.challengeId);
      sayChallengeSeen(payload.challengeId);
      // Our points for the first challenge came back.
      qcRef.current.invalidateQueries({ queryKey: CHUTA_KEYS.balance });
      // Store the counter-offer's new challengeId so we can accept/decline it
      setCounterOffer({ amount: payload.newWagerAmount, opponentNickname: payload.opponentNickname, challengeId: payload.challengeId });
      setModalState("counter" as ModalState);
    };

    const unsubDeclined = onChallengeDeclinedScoped(handleDeclined);
    const unsubTimeout = onChallengeTimeoutScoped(handleTimeout);
    const unsubCounter = onChallengeCounterScoped(handleCounter);
    // Their counter-offer ran out, or they withdrew it: close its window.
    const counterGone = ({ challengeId: id }: { challengeId: string }) => {
      if (id === counterShown.current && !acceptingCounter.current) closeModal();
    };
    const unsubClosed = onChallengeClosedScoped(counterGone);
    const unsubCancelled = onChallengeCancelledScoped(counterGone);
    const unsubSeen = onChallengeSeenScoped(({ challengeId: id }) => {
      seenIds.current.add(id);
      if (id === activeChallengeIdRef.current) setSeen(true);
    });

    // challenge_accepted is bound directly to the socket with its own handler
    // reference — deliberately NOT via the shared onChallengeAccepted /
    // offChallengeAccepted helpers used for the other three events above.
    // offChallengeAccepted() calls socket.off("challenge_accepted") with no
    // handler argument, which removes EVERY listener bound to that event name,
    // not just Lobby's own. TournamentWatcher (mounted once, globally, for the
    // whole session) also listens for "challenge_accepted" to route knockout
    // tournament matches into /game. Calling offChallengeAccepted() here — on
    // every Lobby mount AND unmount — was silently deleting TournamentWatcher's
    // listener the first time a user navigated away from /lobby, which is the
    // default landing route for every registered user. After that, the server
    // still emitted challenge_accepted correctly for a tournament match, but
    // nothing on the client was left listening for it, so the tournament
    // detail screen just sat there with no navigation into the match.
    // Binding/removing by reference here avoids touching any other
    // component's listeners, and Socket.IO's client-side listener list
    // persists across reconnects, so there's no need to re-bind on "connect"
    // the way the other three events below (harmlessly, since Lobby is their
    // only consumer) already do.
    const socket = getSocket();
    socket.on("challenge_accepted", handleChallengeAccepted);

    // NOTE: there was previously a `socket.on("connect", ...)` here that
    // re-registered the listeners on every reconnect, with cleanup attempting
    // `socket.off("connect", registerListeners)`. That removed nothing: the
    // registered handler was an anonymous arrow, not `registerListeners`, so
    // the references never matched. Every Lobby mount leaked another `connect`
    // handler, and each one re-ran the by-name teardown, so a reconnect could
    // wipe listeners belonging to other components. It is gone entirely rather
    // than repaired, because Socket.IO preserves client-side listeners across
    // reconnects, making the whole re-registration unnecessary.
    return () => {
      socket.off("challenge_accepted", handleChallengeAccepted);
      unsubDeclined();
      unsubTimeout();
      unsubCounter();
      unsubSeen();
      unsubClosed();
      unsubCancelled();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Handle auto-start from poll if socket message was missed.
  // SAFETY: Only triggers if (a) we are actively waiting, (b) active match exists,
  // and (c) the matchId matches our current challengeId — prevents ghost redirects.
  useEffect(() => {
    if (!isPollingForMatch || !activeMatchData?.match) return;

    const match = activeMatchData.match;

    // Safety: don't redirect if match has no questions (stale/incomplete data)
    if (!match.questions || match.questions.length === 0) return;
    if (!match.matchId) return;

    // CRITICAL: Only act on the challenge we just created (its match has the same id).
    // Until its id is known, no match can be ours: it would be an old one.
    if (!challengeId || match.matchId !== challengeId) return;

    // Never start a match we can't name a real opponent for. This used to fall
    // back to `{ name: "Opponent", avatar: "" }`, which put the player into a
    // real, wagered game against nobody — no answers could ever arrive from
    // "them", so it hung until the AFK/forfeit sweep resolved it.
    const { opponent } = match;
    if (!opponent?.userId) {
      console.warn("[Lobby] Match arrived without a real opponent — not starting", match.matchId);
      return;
    }

    soundEngine.stopBellLoop();
    soundEngine.play("start_challenge");
    setModalState("accepted");

    sessionStorage.removeItem("matchEnded");
    sessionStorage.setItem("currentMatch", JSON.stringify({
      matchId: match.matchId,
      player1: { name: userProfile.nickname, avatar: userProfile.avatar },
      player2: { userId: opponent.userId, name: opponent.nickname, avatar: opponent.avatarUrl },
      questions: match.questions,
      challengerId: match.challengerId,
      ...(match.mode ? { mode: match.mode } : {}),
    }));

    joinMatch(match.matchId);
    setTimeout(() => navigate("/game"), 800);
  }, [activeMatchData, isPollingForMatch, challengeId, navigate, userProfile]);

  const players = (data?.players ?? []).filter((p) =>
    searchQuery === "" || p.nickname.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const totalPages = data?.totalPages ?? 1;

  const handleChallenge = (player: LobbyPlayer) => {
    setSelectedPlayer(player);
    setModalState("challenge");
    soundEngine.startBellLoop();
  };

  const { mutate: getOrCreateConversation } = useGetOrCreateConversation();
  const handleMessage = (player: LobbyPlayer) => {
    getOrCreateConversation(player.userId, {
      onSuccess: (res) => {
        navigate("/chat", { state: { openConversationId: res.conversationId } });
      },
    });
  };

  const handleChallengeSubmit = (payload: { categoryId: string; categoryName: string; wagerAmount: number; mode?: import("@/features/game-types/model").TypeId | null }) => {
    setGameType(payload.mode ?? null);
    setSelectedCategories([payload.categoryName]); // display name for UI
    setSelectedCategoryId(payload.categoryId);     // UUID for API
    setWagerAmount(payload.wagerAmount);
    setChallengeError(null);
    setModalState("confirm");
  };

  const handleConfirmChallenge = () => {
    if (!selectedPlayer) return;
    activeChallengeIdRef.current = null;
    earlyAccept.current = null;
    setChallengeId(null);
    setSeen(false);
    setModalState("waiting");

    createChallenge(
      {
        wagerAmount,
        categoryId: selectedCategoryId,  // real UUID
        opponentId: selectedPlayer.userId,
        ...(gameType ? { gameType } : {}),
      },
      {
        onSuccess: (data) => {
          if (data.success) {
            setChallengeId(data.challengeId);
            activeChallengeIdRef.current = data.challengeId;
            useLobbyHandles.getState().add(data.challengeId);
            if (seenIds.current.has(data.challengeId)) setSeen(true);
            const early = earlyAccept.current;
            earlyAccept.current = null;
            if (early?.challengeId === data.challengeId) startAccepted.current(early);
          } else {
            setChallengeError("Failed to create challenge");
            setModalState("confirm");
          }
        },
        onError: (err) => {
          setChallengeError((err as Error).message ?? "Failed to create challenge");
          setModalState("confirm");
        },
      }
    );
  };

  // Resend after time ran out: withdraw the old one (its points come back) and send it again.
  const handleResend = () => {
    if (challengeId) cancelChallenge(challengeId);
    handleConfirmChallenge();
  };

  const handleCancelChallenge = () => {
    if (challengeId) {
      cancelChallenge(challengeId);
    }
    closeModal();
  };

  const closeModal = () => {
    soundEngine.stopBellLoop();
    setModalState("none");
    setSelectedPlayer(null);
    setSelectedCategories([]);
    setSelectedCategoryId("");
    setWagerAmount(0);
    setChallengeId(null);
    setChallengeError(null);
    setCounterOffer(null);
    activeChallengeIdRef.current = null;
    earlyAccept.current = null;
    setSeen(false);
    useLobbyHandles.getState().clear();
  };

  // Closing "they want to change the points" is a no: say so, so their points come back now.
  const closeStatus = () => {
    if (modalState === "counter" && counterOffer) {
      declineCounterChallenge(counterOffer.challengeId);
    }
    closeModal();
  };

  // Morgan clubs: yours, and everyone's on screen, in one request each.
  const { data: myClub } = useMyClub();
  const clubOf = useClubsOf((data?.players ?? []).map((p) => p.userId));
  // Album looks (titles and frames): yours from your climb, others in one batched request. None shows if either fails.
  const myLook = useClimb().data?.collection?.look ?? null;
  const lookOf = useLooksOf((data?.players ?? []).map((p) => p.userId));
  const [clubOpen, setClubOpen] = useState(false);
  // "?club=1" (from a notification or the guide) opens the clubs, also when already in the lobby.
  const wantsClub = new URLSearchParams(location.search).has("club");
  useEffect(() => { if (wantsClub) setClubOpen(true); }, [wantsClub]);
  const closeClub = () => {
    setClubOpen(false);
    if (new URLSearchParams(location.search).has("club")) navigate(location.pathname, { replace: true, state: location.state });
  };

  const me = { name: userProfile.nickname, avatar: userProfile.avatar, club: myClub?.club ?? null };
  const stats = useQuizProfileStore((s) => s.profile?.lobbyStats);
  const { data: boardData } = useChallenges({ status: "pending" });
  const openChallenges = boardData?.challenges?.length ?? 0;

  // Everyone who can be challenged right now, for the face-off at the top.
  const aiPlayers = aiEnabled ? aiData.opponents : [];
  const aiFound = aiPlayers.some((o) => o.nickname.toLowerCase().includes(searchQuery.toLowerCase()));
  const rivals: Rival[] = [
    ...aiPlayers.map((o) => ({
      id: `ai-${o.key}`,
      name: o.nickname,
      avatar: o.avatarUrl,
      line: `${o.levelLabel}, AI player`,
      challenge: () => setAiTarget({ opponent: o }),
    })),
    ...(data?.players ?? []).map((p) => ({
      id: `p-${p.userId}`,
      name: p.nickname,
      avatar: p.avatarUrl,
      line: record(p.wins, p.losses),
      club: clubOf(p.userId),
      worn: lookOf(p.userId),
      challenge: () => handleChallenge(p),
    })),
  ];
  // Someone different waits there on each visit, and stays until the player looks at someone else.
  const [rivalId, setRivalId] = useState<string | null>(null);
  const [firstPick] = useState(() => Math.random());
  const rival =
    rivals.find((r) => r.id === rivalId) ?? rivals[Math.floor(firstPick * (aiPlayers.length || rivals.length))] ?? null;
  const someoneElse = () => {
    const others = rivals.filter((r) => r.id !== rival?.id);
    if (others.length === 0) return;
    sounds.hop();
    setRivalId(others[Math.floor(Math.random() * others.length)].id);
  };

  return (
    <>
      <main className="lb lb-main">
        <div className="lb-in">
        <label className="lb-field lb-search">
          <Search className="w-5 h-5" />
          <input
            type="search"
            placeholder="Search players"
            aria-label="Search players"
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
          />
        </label>

        {/* While searching, the results come straight to the top. */}
        {!searchQuery && (
          <>
            {(rival || isLoading) && (
              <Stage
                me={{ ...me, worn: myLook, line: stats && stats.wins + stats.losses > 0 ? record(stats.wins, stats.losses) : "No games yet" }}
                rival={rival}
                onSomeoneElse={rivals.length > 1 ? someoneElse : undefined}
                onInvite={() => setShowInviteModal(true)}
              />
            )}
            <Plates />
            <PlaySection opponents={aiPlayers} onStart={(opponent, mode) => setAiTarget({ opponent, mode })} />
            {myClub && <ClubStrip me={myClub} onOpen={() => { sounds.hop(); setClubOpen(true); }} />}
            {/* Live matches happening right now: renders nothing when idle */}
            <LiveMatchesPanel />
          </>
        )}

        <div className="lb-tabs">
          <div role="tablist" aria-label="Lobby">
            {(["players", "challenges"] as const).map((tab) => (
              <button key={tab} role="tab" aria-selected={lobbyTab === tab} onClick={() => setLobbyTab(tab)}>
                {tab === "players" ? "Players" : "Challenge board"}
                {tab === "challenges" && openChallenges > 0 && <span>{openChallenges}</span>}
              </button>
            ))}
          </div>
          <button className="lb-invite" onClick={() => setShowInviteModal(true)} aria-label="Invite a friend">
            <UserPlus className="w-5 h-5" />
            <span>Invite a friend</span>
          </button>
        </div>

        {lobbyTab === "players" ? (
          <>
            <AiOpponentsSection
              search={searchQuery}
              onPlay={(opponent) => setAiTarget({ opponent })}
              onPeek={(opponent) => setRivalId(`ai-${opponent.key}`)}
            />

            {isLoading ? (
              <div className="lb-wall on" aria-label="Loading players">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="lb-ghost" />
                ))}
              </div>
            ) : players.length > 0 ? (
              <section aria-labelledby="online-title">
                <div className="lb-head">
                  <h2 id="online-title">Online now</h2>
                  <p>Play for free, or put Morgan Points on it.</p>
                </div>
                <div className="lb-wall on">
                  {players.map((player) => (
                    <LobbyPlayerCard
                      key={player.userId}
                      name={player.nickname}
                      avatar={player.avatarUrl}
                      points={Number(player.chutaBalance ?? 0)}
                      wins={player.wins}
                      losses={player.losses}
                      onChallenge={() => handleChallenge(player)}
                      onPeek={() => setRivalId(`p-${player.userId}`)}
                      userId={player.userId}
                      club={clubOf(player.userId)}
                      onMessage={() => handleMessage(player)}
                    />
                  ))}
                </div>
              </section>
            ) : aiFound ? (
              // AI players are always there to play, so the lobby is never empty: no "No players online" screen.
              null
            ) : searchQuery ? (
              <EmptyState title={`No players called "${searchQuery}"`}>Check the spelling, or invite them to play you.</EmptyState>
            ) : (
              <EmptyState
                title="It's quiet right now"
                action={
                  <button onClick={() => setShowInviteModal(true)} className="lb-btn main">
                    <UserPlus className="w-5 h-5" /> Invite a friend to play
                  </button>
                }
              >
                Nobody is online this minute. Bring a friend and start the first match.
              </EmptyState>
            )}

            {totalPages > 1 && (
              <div className="lb-pages">
                <button className="lb-btn" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>Back</button>
                <span>Page {page} of {totalPages}</span>
                <button className="lb-btn" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next</button>
              </div>
            )}
          </>
        ) : (
          <ChallengeBoardTab
            onAccept={(challengeId, matchId, challenger, questions, mode) => {
              // Safety check: don't navigate if no questions
              if (!questions || questions.length === 0) {
                console.warn("[Lobby] Challenge accepted but no questions received");
                return;
              }
              // Same rule as the accepted-match handler above: a match without
              // a real, identified opponent is not playable, so don't enter it.
              if (!challenger?.userId) {
                console.warn("[Lobby] Challenge accepted without a real opponent — not starting", matchId);
                return;
              }
              soundEngine.play("start_challenge");
              const stored = sessionStorage.getItem("userProfile");
              const me = stored ? JSON.parse(stored) : { nickname: "You", avatar: "" };
              sessionStorage.removeItem("matchEnded");
              sessionStorage.setItem("currentMatch", JSON.stringify({
                matchId,
                player1: { name: me.nickname, avatar: me.avatar },
                player2: { userId: challenger.userId, name: challenger.nickname, avatar: challenger.avatarUrl },
                questions: questions ?? [],
                challengerId: challenger.userId,
                ...(mode ? { mode } : {}),
              }));
              // Join match room immediately
              joinMatch(matchId);
              navigate("/game");
            }}
          />
        )}
        </div>
      </main>

      {aiTarget && (
        <AiStartModal
          meClub={me.club}
          key={aiTarget.opponent.key + (aiTarget.categoryId ?? "") + (aiTarget.mode?.id ?? "")}
          opponent={aiTarget.opponent}
          me={me}
          initialCategoryId={aiTarget.categoryId}
          mode={aiTarget.mode}
          onClose={() => setAiTarget(null)}
        />
      )}

      {clubOpen && myClub && (
        <ClubSheet
          me={myClub}
          name={me.name}
          avatar={me.avatar}
          onTopUp={(target) => navigate(`/wallet?reach=${target}`)}
          onClose={closeClub}
        />
      )}
      {showInviteModal && (
        <InviteSheet me={me} onClose={() => setShowInviteModal(false)} />
      )}

      {modalState === "challenge" && selectedPlayer && (
        <ChallengeModal
          player={{ name: selectedPlayer.nickname, avatar: selectedPlayer.avatarUrl, userId: selectedPlayer.userId }}
          meClub={me.club}
          opponentClub={clubOf(selectedPlayer.userId)}
          me={me}
          onClose={closeModal}
          onChallenge={handleChallengeSubmit}
        />
      )}

      {(["confirm", "waiting", "timeout", "rejected", "accepted", "counter"] as ModalState[]).includes(modalState) && selectedPlayer && (
        <ChallengeStatusModal
          meClub={me.club}
          opponentClub={clubOf(selectedPlayer.userId)}
          type={modalState as "confirm" | "waiting" | "timeout" | "rejected" | "accepted" | "counter"}
          player={{ name: selectedPlayer.nickname, avatar: selectedPlayer.avatarUrl }}
          challenger={{ name: userProfile.nickname || "You", avatar: userProfile.avatar }}
          categories={selectedCategories.length > 0 ? selectedCategories : ["General knowledge"]}
          wagerAmount={wagerAmount}
          gameType={gameType ? TYPES[gameType].name : null}
          counterAmount={counterOffer?.amount}
          onClose={closeStatus}
          onConfirm={isCreatingChallenge ? undefined : handleConfirmChallenge}
          error={challengeError}
          onCancel={handleCancelChallenge}
          onResend={handleResend}
          seen={seen}
          onEditTerms={() => setModalState("challenge")}
          onBackToLobby={closeModal}
          onTimeout={() => setModalState("timeout")}
          onAcceptCounter={() => {
            if (!counterOffer) return;
            acceptingCounter.current = true;
            acceptCounterChallenge(counterOffer.challengeId, {
              onSettled: () => { acceptingCounter.current = false; },
              onSuccess: (res) => {
                if (res.matchId) {
                  closeModal();
                  const stored = sessionStorage.getItem("userProfile");
                  const me = stored ? JSON.parse(stored) : { nickname: "You", avatar: "" };
                  sessionStorage.removeItem("matchEnded");
                  sessionStorage.setItem("currentMatch", JSON.stringify({
                    matchId: res.matchId,
                    player1: { name: me.nickname, avatar: me.avatar },
                    player2: selectedPlayer
                      ? { userId: selectedPlayer.userId, name: selectedPlayer.nickname, avatar: selectedPlayer.avatarUrl }
                      : { name: counterOffer.opponentNickname, avatar: "" },
                    questions: res.questions ?? [],
                    // In a counter-offer, the opponent who countered is now the challenger
                    challengerId: res.challenger?.userId,
                  }));
                  joinMatch(res.matchId);
                  navigate("/game");
                }
              },
              onError: (err) => {
                setChallengeError((err as Error).message ?? "Failed to accept counter offer");
              },
            });
          }}
          onDeclineCounter={() => {
            if (counterOffer) {
              declineCounterChallenge(counterOffer.challengeId, {
                onSuccess: () => closeModal(),
                onError: () => closeModal(),
              });
            } else {
              closeModal();
            }
          }}
        />
      )}
    </>
  );
};

export default Lobby;
