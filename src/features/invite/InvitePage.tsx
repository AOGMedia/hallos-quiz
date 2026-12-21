import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAiOpponents } from "@/features/ai-opponents/hooks";
import { WELCOME_MP } from "@/features/guide/content";
import { useExistingPlayer } from "@/features/onboarding/useExistingPlayer";
import Sheet from "@/features/shared/Sheet";
import { CHUTA_KEYS, useChutaBalance } from "@/hooks/useChutaWallet";
import { useClaimInvite, useResolveInvite } from "@/hooks/useInvite";
import { redirectToSignin, type ResolveInviteError, type ResolveInviteResponse } from "@/lib/api/invite";
import { getMyUserId } from "@/lib/auth/currentUser";
import { formatMP, toAmount } from "@/lib/helpers/formatMP";
import { clearPendingInvite, setPendingInvite } from "@/lib/invite/pendingInvite";
import { hasQuizProfile } from "@/store/quizProfileStore";
import { BrokenLink, PaperPlane } from "./art";
import { enterMatch, findLiveGame, myPlayer } from "./enterMatch";
import InviteSheet from "./InviteSheet";
import { Opening, Solo, Versus } from "./Screens";

const COULD_NOT = "That didn't go through. Please try again.";

/**
 * Whether the signed-in person has a player. One made on another device isn't
 * known here yet, so it's looked for before sending them to make a new one.
 */
function usePlayer(lookFor: boolean) {
  const [player, setPlayer] = useState<"yes" | "looking" | "none" | "failed">(hasQuizProfile() ? "yes" : lookFor ? "looking" : "none");
  const { find } = useExistingPlayer();
  const look = useCallback(async () => {
    setPlayer("looking");
    const found = await find();
    setPlayer(found === "found" ? "yes" : found === "failed" ? "failed" : "none");
  }, [find]);
  useEffect(() => {
    if (player === "looking") look();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return { player, look };
}

/** What a friend sees when they open an invite link. */
const InvitePage = ({ token }: { token: string }) => {
  const navigate = useNavigate();
  const { data, isLoading, isFetching, error, refetch } = useResolveInvite(token);

  // Kept so the invite is still waiting after signing in or making a player.
  useEffect(() => setPendingInvite(token), [token]);

  const status = (error as ResolveInviteError | null)?.status;
  const dead = status === 404 || (!!data && (!data.found || !data.inviter));
  const ended = !!data?.inviter && !data.valid;
  const mine = !!data?.inviter && data.inviter.userId === getMyUserId();
  useEffect(() => {
    if (dead || ended || mine) clearPendingInvite();
  }, [dead, ended, mine]);

  if (isLoading) return <Opening />;
  if (dead) {
    return (
      <Solo art={<BrokenLink />} title="This link doesn't work" text="Part of it may be missing. Ask your friend to send it again.">
        <button className="lb-btn main" onClick={() => navigate("/lobby")}>Go to Hallos Quiz</button>
      </Solo>
    );
  }
  if (!data) {
    return (
      <Solo art={<BrokenLink />} title="We couldn't open your invite" text="Check your internet and try again. Your invite is still there.">
        <button className="lb-btn main" onClick={() => refetch()} disabled={isFetching}>{isFetching ? "Trying" : "Try again"}</button>
      </Solo>
    );
  }
  if (mine) return <MyOwn invite={data} />;
  return <Theirs token={token} invite={data} />;
};

/** You opened your own link: into its game if one is on, otherwise send it on. */
const MyOwn = ({ invite }: { invite: ResolveInviteResponse }) => {
  const navigate = useNavigate();
  const [sending, setSending] = useState(false);
  const { player } = usePlayer(true);
  const { data: game, isLoading } = useQuery({
    queryKey: ["invite", "live-game"],
    queryFn: () => findLiveGame(),
    retry: 1,
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });

  if (isLoading || player === "looking") return <Opening />;
  if (game) return <Ready matchId={game.matchId} friend={game.opponent} mp={toAmount(invite.wagerAmount)} category={invite.categoryName} />;
  return (
    <>
      <Solo art={<PaperPlane />} title="This is your own invite" text="Send it to a friend. When they open it, you'll be the one waiting to play them.">
        <button className="lb-btn main" onClick={() => setSending(true)}>Send it to a friend</button>
        <button className="iv-link" onClick={() => navigate("/lobby")}>Go to the lobby</button>
      </Solo>
      {sending && <InviteSheet me={myPlayer()} onClose={() => setSending(false)} />}
    </>
  );
};

type After = "told" | "ended" | "over" | { ready: string };

const Theirs = ({ token, invite }: { token: string; invite: ResolveInviteResponse }) => {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { inviter, categoryName, valid } = invite;
  const friend = inviter.nickname;
  const mp = toAmount(invite.wagerAmount);
  const isGame = !!invite.categoryId;

  const signedIn = getMyUserId() !== null;
  const { player, look } = usePlayer(signedIn && valid);
  const [after, setAfter] = useState<After | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const busy = useRef(false);
  const { mutateAsync: claim } = useClaimInvite();

  const lobby = () => navigate("/lobby");
  const accept = async () => {
    if (busy.current) return;
    busy.current = true;
    setJoining(true);
    setProblem(null);
    try {
      const res = await claim(token);
      clearPendingInvite();
      if (res.matched && res.matchId) {
        qc.invalidateQueries({ queryKey: CHUTA_KEYS.balance });
        const first = res.matchPayload;
        if (first?.questions?.length) {
          enterMatch({ matchId: res.matchId, questions: first.questions, challengerId: first.challenger?.userId ?? inviter.userId, opponent: inviter });
          navigate("/game", { replace: true });
          return;
        }
        // Accepted before: back into that game, if it's still on.
        const game = await findLiveGame(res.matchId).catch(() => undefined);
        if (game) {
          enterMatch(game);
          navigate("/game", { replace: true });
          return;
        }
        setAfter(game === null ? "over" : { ready: res.matchId });
      } else {
        setAfter(res.outcome === "expired" || res.outcome === "revoked" ? "ended" : "told");
      }
    } catch {
      setProblem(COULD_NOT);
    }
    busy.current = false;
    setJoining(false);
  };

  if (player === "looking") return <Opening />;
  const me = player === "yes" ? myPlayer() : undefined;

  if (!valid || after === "ended") {
    return (
      <Versus me={me} friend={inviter} title="This invite has ended" text={`Ask ${friend} for a new link, or jump in and find someone else to play.`}>
        <button className="lb-btn main" onClick={lobby}>Find someone to play</button>
      </Versus>
    );
  }
  if (after === "told") return <Told me={me} friend={inviter} />;
  if (after === "over") {
    return (
      <Versus me={me} friend={inviter} title="That game is over" text={`You can challenge ${friend} again from the lobby whenever they're online.`}>
        <button className="lb-btn main" onClick={lobby}>Go to the lobby</button>
      </Versus>
    );
  }
  if (after) return <Ready matchId={after.ready} friend={inviter} mp={mp} category={categoryName} />;

  const shared = {
    me,
    friend: inviter,
    online: inviter.online,
    title: isGame ? `${friend} wants to play you` : `${friend} invited you to play`,
    category: categoryName,
    mp: isGame || mp > 0 ? mp : undefined,
  };

  if (!signedIn) {
    return (
      <Versus {...shared} text={`Sign in and you come straight back here. New to Hallos? You get ${WELCOME_MP} MP free to start.`}>
        <button className="lb-btn main" onClick={() => redirectToSignin(token)}>Sign in to play</button>
        <button className="iv-link" onClick={() => redirectToSignin(token, "signup")}>Create an account</button>
      </Versus>
    );
  }
  if (player === "failed") {
    return (
      <Versus {...shared} text="We couldn't look for your player just now." error="Check your internet and try again.">
        <button className="lb-btn main" onClick={look}>Try again</button>
      </Versus>
    );
  }
  if (player === "none") {
    const covered = mp > 0 && mp <= WELCOME_MP ? ", so this game is covered" : " to start with";
    return (
      <Versus {...shared} text={`Pick a nickname and a picture first. You get ${WELCOME_MP} MP free${covered}.`} note="We bring you right back here after.">
        <button className="lb-btn main" onClick={() => navigate("/profile")}>Make your player</button>
      </Versus>
    );
  }
  return <Offer {...shared} mp={shared.mp} isGame={isGame} joining={joining} problem={problem} onAccept={accept} onLater={lobby} />;
};

interface OfferProps {
  me?: { name: string; avatar: string };
  friend: ResolveInviteResponse["inviter"];
  online: boolean;
  title: string;
  category: string | null;
  mp?: number;
  isGame: boolean;
  joining: boolean;
  problem: string | null;
  onAccept: () => void;
  onLater: () => void;
}

/** The choice itself. Nothing starts and no points move until they accept. */
const Offer = ({ isGame, joining, problem, onAccept, onLater, ...page }: OfferProps) => {
  const navigate = useNavigate();
  const { data: wallet } = useChutaBalance();
  const { friend, online, mp = 0 } = page;
  const have = wallet ? toAmount(wallet.balance) : null;

  if (have !== null && have < mp) {
    return (
      <Versus {...page} text={`You have ${formatMP(have)} MP and this game needs ${formatMP(mp)}.`}>
        <button className="lb-btn main" onClick={() => navigate("/wallet")}>Get more MP</button>
        <button className="iv-link" onClick={onLater}>Go to the lobby</button>
      </Versus>
    );
  }
  const starts = isGame && online;
  const text = starts
    ? "Same questions for both of you. Most points wins."
    : online
      ? `Accept and we'll let ${friend.nickname} know, so they can challenge you.`
      : `${friend.nickname} is offline right now. Accept and we'll let them know you're ready.`;
  const note = mp <= 0 ? undefined : starts ? `Your ${formatMP(mp)} MP goes in when the game starts.` : "No MP goes in until you both start.";
  return (
    <Versus {...page} text={text} error={problem} note={note}>
      <button className="lb-btn main" onClick={onAccept} disabled={joining}>
        {joining ? "Joining" : problem ? "Try again" : starts ? "Accept and play" : "Accept"}
      </button>
      <button className="iv-link" onClick={onLater} disabled={joining}>Not now</button>
    </Versus>
  );
};

const Told = ({ me, friend }: { me?: { name: string; avatar: string }; friend: ResolveInviteResponse["inviter"] }) => {
  const navigate = useNavigate();
  const { data: ai } = useAiOpponents();
  const rivals = ai?.enabled ? ai.opponents : [];
  const warmUp = () => navigate("/lobby", { state: { aiRematch: { opponentKey: rivals[Math.floor(Math.random() * rivals.length)].key } } });
  return (
    <Versus me={me} friend={friend} online={friend.online} title={`${friend.nickname} knows you're ready`}
      text={`They'll challenge you when you're both online and free.${rivals.length ? " Warm up while you wait, it's free." : ""}`}>
      {rivals.length > 0 && <button className="lb-btn main" onClick={warmUp}>Play an AI player</button>}
      <button className={rivals.length ? "iv-link" : "lb-btn main"} onClick={() => navigate("/lobby")}>Go to the lobby</button>
    </Versus>
  );
};

interface ReadyProps {
  matchId: string;
  friend: { nickname: string; avatarUrl?: string | null };
  mp: number;
  category: string | null;
}

/** The game is on and the points are in: go and play it. */
const Ready = ({ matchId, friend, mp, category }: ReadyProps) => {
  const navigate = useNavigate();
  const [opening, setOpening] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  const play = async () => {
    setLeaving(false);
    setOpening(true);
    setProblem(null);
    try {
      const game = await findLiveGame(matchId);
      if (game) {
        enterMatch(game);
        navigate("/game", { replace: true });
        return;
      }
      setProblem("That game is over. You can start a new one from the lobby.");
    } catch {
      setProblem("We couldn't open your game. Please try again.");
    }
    setOpening(false);
  };

  return (
    <>
      <Versus me={myPlayer()} friend={friend} online title="Your game is ready" category={category} mp={mp} error={problem}
        text={mp > 0 ? `${friend.nickname} is waiting and both of you have put in ${formatMP(mp)} MP.` : `${friend.nickname} is waiting for you.`}>
        <button className="lb-btn main" onClick={play} disabled={opening}>{opening ? "Joining" : "Play now"}</button>
        <button className="iv-link" onClick={() => (mp > 0 && !problem ? setLeaving(true) : navigate("/lobby"))} disabled={opening}>
          {problem ? "Go to the lobby" : "Not yet"}
        </button>
      </Versus>
      {leaving && (
        <Sheet title="Leave this game?" onClose={() => setLeaving(false)}
          lead={`Your ${formatMP(mp)} MP is already in and ${friend.nickname} is waiting. If you don't play, you can lose it.`}>
          <div className="lb-acts">
            <button className="lb-btn" onClick={() => navigate("/lobby")}>Leave</button>
            <button className="lb-btn main" onClick={play}>Play now</button>
          </div>
        </Sheet>
      )}
    </>
  );
};

export default InvitePage;
