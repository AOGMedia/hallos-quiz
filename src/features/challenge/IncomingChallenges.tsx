import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import IncomingChallengeModal from "@/components/modals/IncomingChallengeModal";
import { isType } from "@/features/game-types/model";
import { myPlayer } from "@/features/invite/enterMatch";
import { useAcceptChallenge, useCounterOffer, useDeclineChallenge } from "@/hooks/useChallenge";
import { getMyUserId } from "@/lib/auth/currentUser";
import { getChallenges } from "@/lib/api/lobby";
import { soundEngine } from "@/lib/soundEngine";
import { joinMatch, sayChallengeSeen } from "@/lib/socket/emitters";
import { onChallengeCancelledScoped, onChallengeClosedScoped, onIncomingChallengeScoped, type IncomingChallengePayload } from "@/lib/socket/events";
import { getSocket } from "@/lib/socket/socket";
import { getToken } from "@/store/authStore";
import { hasQuizProfile } from "@/store/quizProfileStore";
import { CHECK_EVERY_MS, fromBoard, msLeft } from "./incoming";
import { useClubsOf, useMyClub } from "@/features/clubs/useClubs";
import CounterWait, { type CounterSent } from "./CounterWait";
import { handledByLobby, useLobbyHandles } from "./lobbyHandles";

/** In a real match: the challenge waits, it doesn't cover the questions. */
const PLAYING = ["/game", "/tournament/play"];

/**
 * Challenges sent to this player, on every screen of the app.
 *
 * It used to live in the lobby's layout, so a challenge that arrived on any
 * other screen (the invite page, a campaign quiz, player setup) was thrown away,
 * and nothing ever asked for it again. Now it listens for the live message AND
 * asks the server every few seconds, when the app comes back to the front and
 * after a reconnect, so a missed message still turns up within seconds.
 */
const IncomingChallenges = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [current, setCurrent] = useState<IncomingChallengePayload | null>(null);
  const [accepting, setAccepting] = useState(false);
  const [acceptError, setAcceptError] = useState<string | null>(null);
  const [counterError, setCounterError] = useState<string | null>(null);
  /** Our counter-offer, waiting for their answer. */
  const [counterSent, setCounterSent] = useState<CounterSent | null>(null);
  const lobbyIds = useLobbyHandles((s) => s.ids);
  /** Answered, closed or over: never offered again. */
  const done = useRef(new Set<string>());
  const seen = useRef(new Set<string>());
  /** Rung once each: coming back to the same challenge stays quiet. */
  const rung = useRef(new Set<string>());
  /** When each challenge first reached this screen. */
  const arrived = useRef(new Map<string, number>());
  const now = useRef({ current, accepting });
  useEffect(() => { now.current = { current, accepting }; }, [current, accepting]);

  const myClub = useMyClub().data?.club ?? null;
  const clubOf = useClubsOf([current?.challenger.userId]);
  const { mutate: accept } = useAcceptChallenge();
  const { mutate: decline } = useDeclineChallenge();
  const { mutate: counter } = useCounterOffer();

  const reset = () => { setAccepting(false); setAcceptError(null); setCounterError(null); };
  const finish = useCallback((id: string) => {
    done.current.add(id);
    setCurrent((c) => (c?.challengeId === id ? null : c));
    reset();
  }, []);
  const offer = useCallback((c: IncomingChallengePayload) => {
    if (done.current.has(c.challengeId) || msLeft(c) <= 1000) return;
    // An answer to our own challenge: the lobby's window shows it.
    if (handledByLobby(useLobbyHandles.getState().ids, c)) return;
    if (!arrived.current.has(c.challengeId)) arrived.current.set(c.challengeId, Date.now());
    setCurrent((shown) => shown ?? c);
  }, []);

  useEffect(() => {
    // Without a token the socket would be opened, and stay, signed out.
    if (!getToken()) return;
    let stopped = false;
    let asking = false;
    const check = async () => {
      if (stopped || asking || document.hidden || !hasQuizProfile()) return;
      asking = true;
      const askedAt = Date.now();
      try {
        const me = getMyUserId();
        const { challenges = [] } = await getChallenges({ status: "pending", forMe: true, limit: 10 });
        const open = challenges
          .filter((c) => c.opponentId != null && Number(c.opponentId) === me)
          .map(fromBoard)
          .filter((c): c is IncomingChallengePayload => !!c);
        // The one on screen has gone from the list: accepted on another tab,
        // cancelled or run out. Only if it was here before we asked, though.
        const { current: shown, accepting: busy } = now.current;
        if (shown && !busy && !open.some((c) => c.challengeId === shown.challengeId)
          && (arrived.current.get(shown.challengeId) ?? 0) < askedAt - 1000) {
          setCurrent((c) => (c?.challengeId === shown.challengeId ? null : c));
        }
        open.forEach(offer);
      } catch {
        // The next check tries again.
      } finally {
        asking = false;
      }
    };

    const socket = getSocket();
    const onFront = () => { if (!document.hidden) check(); };
    const unsubIncoming = onIncomingChallengeScoped(offer);
    const unsubCancelled = onChallengeCancelledScoped(({ challengeId }) => finish(challengeId));
    // Answered on another of this player's screens: close it here too. The
    // screen accepting it ignores this and carries on into the game.
    const unsubClosed = onChallengeClosedScoped(({ challengeId }) => {
      const { current: shown, accepting: busy } = now.current;
      if (busy && shown?.challengeId === challengeId) return;
      finish(challengeId);
    });
    socket.on("connect", check);
    document.addEventListener("visibilitychange", onFront);
    const timer = window.setInterval(check, CHECK_EVERY_MS);
    check();
    return () => {
      stopped = true;
      unsubIncoming();
      unsubCancelled();
      unsubClosed();
      socket.off("connect", check);
      document.removeEventListener("visibilitychange", onFront);
      clearInterval(timer);
    };
  }, [offer, finish]);

  // It runs out on its own.
  useEffect(() => {
    if (!current) return;
    const timer = window.setTimeout(() => finish(current.challengeId), Math.max(0, msLeft(current)));
    return () => clearTimeout(timer);
  }, [current, finish]);

  const showing = !!current && !PLAYING.includes(pathname) && hasQuizProfile() && !handledByLobby(lobbyIds, current);

  // Let the challenger know it's on screen.
  useEffect(() => {
    if (!showing || !current || seen.current.has(current.challengeId) || document.hidden) return;
    seen.current.add(current.challengeId);
    sayChallengeSeen(current.challengeId);
  }, [showing, current]);

  // Ring like a phone when it arrives; any answer, or it going away, stops it.
  const ringFor = showing ? current?.challengeId : undefined;
  useEffect(() => {
    if (!ringFor || rung.current.has(ringFor)) return;
    rung.current.add(ringFor);
    soundEngine.startRing();
    return () => soundEngine.stopRing();
  }, [ringFor]);

  if (counterSent) return <CounterWait sent={counterSent} onDone={() => setCounterSent(null)} />;
  if (!showing || !current) return null;
  const challenge = current;
  const me = myPlayer();

  return (
    // Any tap on the pop-up quiets the ring, before the player has decided.
    <div style={{ display: "contents" }} onPointerDown={() => soundEngine.stopRing()}>
    <IncomingChallengeModal
      key={challenge.challengeId}
      challenger={{ name: challenge.challenger.nickname, avatar: challenge.challenger.avatarUrl }}
      me={me}
      myClub={myClub}
      challengerClub={clubOf(challenge.challenger.userId)}
      categories={[challenge.categoryName]}
      wagerAmount={challenge.wagerAmount}
      gameType={isType(challenge.gameType?.id) ? challenge.gameType.id : null}
      expiresInSeconds={Math.max(0, Math.floor(msLeft(challenge) / 1000))}
      onAccept={() => {
        soundEngine.stopRing();
        if (accepting) return;
        setAccepting(true);
        setAcceptError(null);
        accept(challenge.challengeId, {
          onSuccess: (res) => {
            setAccepting(false);
            if (!res.matchId) {
              setAcceptError("Could not start the game. The challenge may have run out.");
              return;
            }
            finish(challenge.challengeId);
            sessionStorage.removeItem("matchEnded");
            sessionStorage.setItem("currentMatch", JSON.stringify({
              matchId: res.matchId,
              player1: { name: me.name, avatar: me.avatar },
              player2: { userId: challenge.challenger.userId, name: challenge.challenger.nickname, avatar: challenge.challenger.avatarUrl },
              questions: res.questions ?? [],
              challengerId: challenge.challenger.userId,
              ...(res.mode ? { mode: res.mode } : {}),
            }));
            // Join the match room straight away so no opponent_progress is missed.
            joinMatch(res.matchId);
            navigate("/game");
          },
          onError: (err) => {
            setAccepting(false);
            setAcceptError((err as Error).message ?? "Couldn't accept. Please try again.");
          },
        });
      }}
      onDecline={() => {
        soundEngine.stopRing();
        decline(challenge.challengeId, { onSettled: () => finish(challenge.challengeId) });
      }}
      onCounter={(newAmount) => {
        soundEngine.stopRing();
        setCounterError(null);
        counter(
          { id: challenge.challengeId, payload: { newWagerAmount: newAmount } },
          {
            onSuccess: (res) => {
              finish(challenge.challengeId);
              // Older servers don't say which challenge the counter is: nothing to wait on.
              if (res?.counterOfferId) {
                setCounterSent({
                  counterId: res.counterOfferId,
                  opponent: challenge.challenger,
                  categoryName: challenge.categoryName,
                  amount: res.newWagerAmount ?? newAmount,
                });
              }
            },
            onError: (err) => setCounterError((err as Error).message ?? "Couldn't send your offer."),
          }
        );
      }}
      onClose={() => { soundEngine.stopRing(); finish(challenge.challengeId); }}
      counterError={counterError}
      acceptError={acceptError}
      isAccepting={accepting}
    />
    </div>
  );
};

export default IncomingChallenges;
