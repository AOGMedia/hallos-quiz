import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import Face from "@/features/face-off/Face";
import { readMatch } from "@/features/face-off/match";
import { fetchQuizProfile } from "@/lib/api/quizProfile";
import { getPendingInvite } from "@/lib/invite/pendingInvite";
import { getSocket } from "@/lib/socket/socket";
import { soundEngine } from "@/lib/soundEngine";
import { getToken } from "@/store/authStore";
import { hasQuizProfile, useQuizProfileStore } from "@/store/quizProfileStore";
import { Someone } from "./art";
import { enterMatch, findLiveGame } from "./enterMatch";
import "@/features/lobby/lobby.css";
import "./invite.css";

interface Claimed {
  inviteId: string;
  friendName: string;
  inviteeUserId: number;
  matched: boolean;
  matchId: string | null;
}
type Friend = Claimed & { avatar?: string; at?: number };

/** Messages not seen yet survive a refresh of this tab (a game can hold one back). */
const KEPT = "quiz-invite-news";
const KEPT_FOR_MS = 30 * 60_000;
const kept = (): Friend[] => {
  try {
    const all: Friend[] = JSON.parse(sessionStorage.getItem(KEPT) ?? "[]");
    return Array.isArray(all) ? all.filter((f) => (f.at ?? 0) > Date.now() - KEPT_FOR_MS) : [];
  } catch {
    return [];
  }
};

/** A moment for the game screen to open first, before offering to. */
const LOBBY_OPENS_MS = 1500;
const STAYS_MS = 15_000;
const PLAYING = ["/game", "/tournament/play", "/campaign/quiz"];
/** Where the reminder about an unopened invite would be in the way. */
const NO_REMINDER = [...PLAYING, "/", "/profile", "/chat"];

/**
 * Small messages about invites, on any page: a friend accepted yours (play
 * them now), or one you haven't answered is still waiting. Never moves the
 * player anywhere by itself.
 */
const InvitePops = () => {
  const { pathname, key } = useLocation();
  const navigate = useNavigate();
  const [friends, setFriends] = useState<Friend[]>(kept);
  useEffect(() => {
    try {
      if (friends.length) sessionStorage.setItem(KEPT, JSON.stringify(friends));
      else sessionStorage.removeItem(KEPT);
    } catch {
      /* storage full or blocked: they just don't survive a refresh */
    }
  }, [friends]);
  const [closed, setClosed] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // Looked at again when a player is made, or found.
  useQuizProfileStore((s) => s.isRegistered);

  useEffect(() => {
    // Without a token the socket would be opened, and stay, signed out.
    if (!getToken()) return;
    const socket = getSocket();
    const timers: number[] = [];
    let gone = false;

    const show = (claimed: Claimed) => {
      // Already in that game.
      if (claimed.matched && readMatch()?.matchId === claimed.matchId) return;
      const them = claimed.inviteeUserId;
      setFriends((all) => [...all.filter((f) => f.inviteeUserId !== them), { ...claimed, at: Date.now() }]);
      if (!PLAYING.includes(window.location.pathname)) soundEngine.play("registered");
      fetchQuizProfile(them)
        .then(({ profile }) => {
          if (!gone) setFriends((all) => all.map((f) => (f.inviteeUserId === them ? { ...f, avatar: profile?.avatarUrl } : f)));
        })
        .catch(() => {});
    };
    const onClaimed = (claimed: Claimed) => {
      if (claimed.matched) timers.push(window.setTimeout(() => show(claimed), LOBBY_OPENS_MS));
      else show(claimed);
    };
    socket.on("quiz_invite_claimed", onClaimed);
    return () => {
      gone = true;
      timers.forEach(clearTimeout);
      socket.off("quiz_invite_claimed", onClaimed);
    };
  }, []);

  // Once they're in that game, there's nothing left to say about it.
  useEffect(() => {
    if (pathname !== "/game") return;
    const matchId = readMatch()?.matchId;
    setFriends((all) => (matchId && all.some((f) => f.matchId === matchId) ? all.filter((f) => f.matchId !== matchId) : all));
  }, [pathname, key]);

  const friend = friends[0];
  // A started game is waiting on them, so it's said anywhere. The rest can wait until the game they're in is done.
  const showFriend = !!friend && (friend.matched || !PLAYING.includes(pathname));
  const next = () => {
    setProblem(null);
    setFriends((all) => all.slice(1));
  };
  const passing = showFriend && !friend.matched ? friend.inviteeUserId : null;
  useEffect(() => {
    if (passing === null) return;
    const timer = setTimeout(next, STAYS_MS);
    return () => clearTimeout(timer);
  }, [passing]);

  const act = async () => {
    if (!friend.matched) {
      next();
      navigate("/lobby", { state: { challenge: { userId: friend.inviteeUserId, nickname: friend.friendName, avatarUrl: friend.avatar ?? "" } } });
      return;
    }
    setOpening(true);
    setProblem(null);
    try {
      const game = await findLiveGame(friend.matchId ?? undefined);
      if (game) {
        enterMatch(game);
        navigate("/game");
      } else {
        setProblem("That game is over.");
      }
    } catch {
      setProblem("We couldn't open it. Please try again.");
    }
    setOpening(false);
  };

  if (showFriend) {
    return (
      <div className="lb iv-pop" role="status">
        <div className="pic"><Face name={friend.friendName} avatar={friend.avatar} side="opp" /></div>
        <p>
          <b className="lb-cut">{friend.friendName} {friend.matched ? "accepted" : "joined"}</b>
          {problem ?? (friend.matched ? "Your game has started." : "They accepted your invite.")}
        </p>
        <button className="go" onClick={act} disabled={opening}>{friend.matched ? "Play now" : "Challenge"}</button>
        <button className="x" onClick={next} aria-label="Close"><X className="w-5 h-5" /></button>
      </div>
    );
  }

  const waiting = getPendingInvite();
  if (!waiting || waiting === closed || !getToken() || !hasQuizProfile()) return null;
  if (NO_REMINDER.includes(pathname) || pathname.startsWith("/invite/")) return null;
  return (
    <div className="lb iv-pop" role="status">
      <div className="pic"><Someone colour="#ffe0c8" /></div>
      <p><b>Your invite is waiting</b>A friend wants to play you.</p>
      <button className="go" onClick={() => navigate(`/invite/${waiting}`)}>Open</button>
      <button className="x" onClick={() => setClosed(waiting)} aria-label="Close"><X className="w-5 h-5" /></button>
    </div>
  );
};

export default InvitePops;
