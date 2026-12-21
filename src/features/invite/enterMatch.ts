import { getActiveMatch, type MatchQuestion } from "@/lib/api/lobby";
import { joinMatch } from "@/lib/socket/emitters";
import { soundEngine } from "@/lib/soundEngine";
import { useQuizProfileStore } from "@/store/quizProfileStore";

export interface Opponent {
  userId: number;
  nickname: string;
  avatarUrl?: string | null;
}

interface Game {
  matchId: string;
  questions: MatchQuestion[];
  challengerId: number;
  opponent: Opponent;
}

/** The signed-in player, as this tab knows them. */
export function myPlayer(): { name: string; avatar: string } {
  try {
    const saved = JSON.parse(sessionStorage.getItem("userProfile") ?? "null");
    if (saved?.nickname) return { name: saved.nickname, avatar: saved.avatar ?? "" };
  } catch {
    /* fall through to the store */
  }
  const { profile } = useQuizProfileStore.getState();
  return { name: profile?.nickname || "You", avatar: profile?.avatarUrl ?? "" };
}

/** Leaves the game where /game looks for it and joins its room. Go to /game right after. */
export function enterMatch({ matchId, questions, challengerId, opponent }: Game) {
  sessionStorage.removeItem("matchEnded");
  sessionStorage.setItem(
    "currentMatch",
    JSON.stringify({
      matchId,
      player1: myPlayer(),
      player2: { userId: opponent.userId, name: opponent.nickname, avatar: opponent.avatarUrl ?? "" },
      questions,
      challengerId,
    })
  );
  soundEngine.play("start_challenge");
  joinMatch(matchId);
}

/**
 * The game against a person that is on right now, ready for enterMatch. With an
 * id, only that game. Null when it's over. Throws when we couldn't find out.
 */
export async function findLiveGame(matchId?: string): Promise<Game | null> {
  const { match } = await getActiveMatch();
  const opponent = match?.opponent;
  if (!match || !opponent?.userId || opponent.isBot || !match.questions?.length) return null;
  if (matchId && match.matchId !== matchId) return null;
  return { matchId: match.matchId, questions: match.questions, challengerId: match.challengerId ?? opponent.userId, opponent };
}
