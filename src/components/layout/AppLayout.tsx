import { useState, useEffect } from "react";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import Sidebar, { type NavItem } from "./Sidebar";
import TopBar from "./TopBar";
import "./shell.css";
import ExitConfirmModal from "@/components/modals/ExitConfirmModal";
import { avatars } from "@/data/gameData";
import { getSocket } from "@/lib/socket/socket";
import {
  onPlayersUpdatedScoped,
  onMatchStateRestoredScoped,
} from "@/lib/socket/events";
import { onChatUnreadUpdateScoped } from "@/lib/socket/chatEvents";
import { fetchQuizProfile } from "@/lib/api/quizProfile";
import { useChutaBalance } from "@/hooks/useChutaWallet";
import { useUnreadCount } from "@/hooks/useChat";
import { useMyActiveTournamentPlay } from "@/hooks/useTournament";
import ActiveTournamentPlayBanner from "@/components/tournament/ActiveTournamentPlayBanner";
import { useChutaWalletStore } from "@/store/chutaWalletStore";
import { useQuizProfileStore, hasQuizProfile } from "@/store/quizProfileStore";
import { useOnlineCountStore } from "@/store/onlineCountStore";
import { useQueryClient } from "@tanstack/react-query";
import { todoCount, useClimb } from "@/features/climb/useClimb";


const PATH_TO_NAV: Record<string, NavItem> = {
  "/lobby":       "lobby",
  "/missions":    "missions",
  "/tournament":  "tournament",
  "/leaderboard": "leaderboard",
  "/chat":        "chat",
  "/wallet":      "cashout",
  "/identity":    "identity",
  "/guide":       "guide",
};

const NAV_TO_PATH: Record<NavItem, string> = {
  lobby:       "/lobby",
  missions:    "/missions",
  tournament:  "/tournament",
  leaderboard: "/leaderboard",
  chat:        "/chat",
  cashout:     "/wallet",
  identity:    "/identity",
  guide:       "/guide",
};

/**
 * The signed-in user's quiz identity, or null if they haven't set one up.
 *
 * Every source here is verified to belong to the *current* user. These stores
 * are shared across accounts on one browser, and this function previously
 * trusted whatever it found — so signing in as a second user showed the first
 * user's nickname, and a persisted `isRegistered` with no profile produced a
 * blank placeholder identity that the app then rendered as `Player_<id>`.
 */
function resolveProfile(): { nickname: string; avatar: string } | null {
  // hasQuizProfile() confirms the persisted store's owner matches the token.
  if (!hasQuizProfile()) return null;

  try {
    // Primary: sessionStorage (set during registration or previous visit).
    // sessionStorage is per-tab and cleared by clearProfileIfNotOwnedByCurrentUser
    // on startup when it belonged to someone else.
    const session = sessionStorage.getItem("userProfile");
    if (session) {
      const parsed = JSON.parse(session);
      if (parsed?.nickname) return parsed;
    }

    // Fallback: the Zustand store, already owner-verified above.
    const { profile } = useQuizProfileStore.getState();
    if (profile?.nickname) {
      const resolved = {
        nickname: profile.nickname,
        avatar: profile.avatarUrl ?? avatars[0],
      };
      sessionStorage.setItem("userProfile", JSON.stringify(resolved));
      return resolved;
    }
  } catch {
    // fall through
  }
  // Registered per the store but no usable nickname anywhere: treat as not set
  // up rather than inventing a blank identity, so the user is routed to setup.
  return null;
}

const AppLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showExit, setShowExit] = useState(false);
  const [onlineCount, setOnlineCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");

  const queryClient = useQueryClient();

  // Sidebar chat badge — self-healing 30s poll (see useUnreadCount), plus an
  // immediate cache invalidation on the chat_unread_update socket push for
  // near-instant updates when the socket is healthy. Both hooks are placed
  // above the `if (!profile) return null` guard below (unlike some of this
  // component's pre-existing effects) so they're never called conditionally.
  const { data: unreadData } = useUnreadCount();
  const { data: activePlayData } = useMyActiveTournamentPlay();
  const { data: climb } = useClimb();
  useEffect(() => {
    return onChatUnreadUpdateScoped(() => {
      queryClient.invalidateQueries({ queryKey: ["chat", "unreadCount"] });
    });
  }, [queryClient]);

  // Real balance from API
  useChutaBalance();
  const balance = useChutaWalletStore((s) => s.balance);

  // Real profile stats
  const quizProfile = useQuizProfileStore((s) => s.profile);
  const wins = quizProfile?.lobbyStats?.wins ?? 0;
  const totalGames = (quizProfile?.lobbyStats?.wins ?? 0) + (quizProfile?.lobbyStats?.losses ?? 0);

  const profile = resolveProfile();
  const userProfile = profile;
  // resolveProfile() returns a fresh object each render, so effects below key
  // off these primitives instead of the object identity — otherwise they'd
  // re-run on every single render.
  const hasProfile = !!profile;
  const profileNickname = profile?.nickname ?? "";

  // No profile at all — redirect to onboarding. This has to happen in an
  // effect, not inline during render: navigate() sets state on the router,
  // and doing that mid-render triggers React's "Cannot update a component
  // while rendering a different component" warning.
  useEffect(() => {
    if (!hasProfile) navigate("/", { replace: true });
  }, [hasProfile, navigate]);

  // Eagerly connect socket so the user is marked active in Redis immediately.
  useEffect(() => {
    getSocket();
  }, []);

  // If profile is incomplete (returning user with no cached profile), fetch it from API
  useEffect(() => {
    if (!hasProfile) return;
    if (profileNickname) return; // already have it
    try {
      const token = sessionStorage.getItem("auth_token");
      if (!token) return;
      // Decode userId from JWT payload (base64)
      const payload = JSON.parse(atob(token.split(".")[1]));
      const userId = payload?.id;
      if (!userId) return;
      fetchQuizProfile(userId).then((res) => {
        if (res.profile) {
          const p = {
            nickname: res.profile.nickname,
            avatar: res.profile.avatarUrl ?? avatars[0],
          };
          sessionStorage.setItem("userProfile", JSON.stringify(p));
          // Update Zustand store
          useQuizProfileStore.getState().setProfile(res.profile);
        }
      }).catch(() => {});
    } catch {
      // ignore
    }
  }, [hasProfile, profileNickname]);

  // Challenges sent to this player are shown app-wide by IncomingChallenges
  // (mounted in App.tsx), so they reach every screen, not just these.
  useEffect(() => {
    const unsubPlayers = onPlayersUpdatedScoped((payload) => {
      setOnlineCount(payload.onlineCount);
      useOnlineCountStore.getState().setCount(payload.onlineCount);
    });
    // Global resilience: if server says we are in a match but we are in AppLayout,
    // we ignore it and let the user stay here (they abandoned the match).
    const unsubRestored = onMatchStateRestoredScoped(() => {
      // Intentionally ignored — user is in dashboard, not in a game
    });

    return () => {
      unsubPlayers();
      unsubRestored();
    };
  }, []);

  // If user navigates ANYWHERE within AppLayout, they are by definition not in a game.
  // Erase any lingering match state.
  useEffect(() => {
    sessionStorage.removeItem("currentMatch");
    sessionStorage.removeItem("matchEnded");
  }, [location.pathname]);

  // Every hook above runs unconditionally — this guard must stay below all of
  // them so hook order is identical on every render.
  //
  // Rendering a spinner rather than `null`: the redirect to "/" runs in an
  // effect, so there is at least one paint before it takes hold, and returning
  // null painted that frame as an empty black screen. Any hiccup in the
  // redirect left the user staring at nothing with no way out, which is exactly
  // what the "Go to Lobby" button used to trigger.
  if (!userProfile) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-muted-foreground">Loading your profile…</p>
        <button
          onClick={() => navigate("/", { replace: true })}
          className="text-xs text-muted-foreground underline hover:text-foreground transition-colors"
        >
          Taking too long? Go to setup
        </button>
      </div>
    );
  }

  const activeNav: NavItem =
    PATH_TO_NAV[location.pathname] ?? "lobby";

  const handleNavigate = (item: NavItem) => {
    navigate(NAV_TO_PATH[item]);
  };

  const handleExitConfirm = () => {
    setShowExit(false);
    sessionStorage.removeItem("userProfile");
    sessionStorage.removeItem("auth_token");
    sessionStorage.removeItem("currentMatch");
    sessionStorage.removeItem("matchEnded");
    const parentUrl = import.meta.env.VITE_PARENT_APP_URL ?? "https://www.hallos.net";
    window.location.href = `${parentUrl}/dashboard`;
  };

  return (
    <div className="shell">
      <Sidebar
        activeItem={activeNav}
        onNavigate={handleNavigate}
        onExit={() => setShowExit(true)}
        unreadCount={unreadData?.unreadCount}
        hasActivePlay={!!activePlayData && activePlayData.type !== "none"}
        missionsCount={todoCount(climb)}
      />

      <div className="flex-1 flex flex-col overflow-hidden">
        <TopBar
          onlineCount={onlineCount}
          zetaPoints={balance}
          wins={wins}
          totalGames={totalGames}
          userAvatar={userProfile.avatar}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />
        <ActiveTournamentPlayBanner />
        {/* Each child route renders here */}
        <Outlet context={{ userProfile, searchQuery, onSearchChange: setSearchQuery }} />
      </div>

      {showExit && (
        <ExitConfirmModal
          onClose={() => setShowExit(false)}
          onConfirm={handleExitConfirm}
        />
      )}

    </div>
  );
};

export default AppLayout;

