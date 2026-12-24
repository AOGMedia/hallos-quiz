import type { GlobalRankingEntry, LobbyRankingEntry, TournamentRankingEntry } from "@/lib/api/leaderboard";
import type { ClubId } from "@/features/clubs/model";

/** The three lists, as the tabs call them. */
export type BoardTab = "overall" | "matches" | "tournaments";

export const TABS: { id: BoardTab; label: string }[] = [
  { id: "overall", label: "Overall" },
  { id: "matches", label: "Matches" },
  { id: "tournaments", label: "Tournaments" },
];

/** Column titles: the money column first, then two more. */
export const COLUMNS: Record<BoardTab, [string, string, string]> = {
  overall: ["Morgan Points", "Wins", "Win rate"],
  matches: ["Won in matches", "Matches", "Win rate"],
  tournaments: ["Prizes", "Won", "Top 3"],
};

/** One line of any list, whatever it came from. */
export interface BoardRow {
  rank: number;
  userId: number;
  name: string;
  avatar?: string;
  /** Morgan Points: won overall, won in matches, or tournament prizes. */
  points: number;
  second: string;
  third: string;
  /** Under the name. */
  note: string;
  /** Their Morgan club, filled in by the page. */
  club?: ClubId | null;
}

const nameOf = (e: { nickname?: string; username?: string }) => e.nickname || e.username || "Player";
const percent = (n: number | undefined) => `${Math.round(n ?? 0)}%`;
const wins = (n: number) => `${n} ${n === 1 ? "win" : "wins"}`;

export const fromOverall = (e: GlobalRankingEntry): BoardRow => ({
  rank: e.rank,
  userId: e.userId,
  name: nameOf(e),
  avatar: e.avatarUrl ?? undefined,
  points: e.totalWinnings ?? 0,
  second: String(e.lobbyStats?.wins ?? 0),
  third: percent(e.lobbyStats?.winRate),
  note: wins(e.lobbyStats?.wins ?? 0),
});

export const fromMatches = (e: LobbyRankingEntry): BoardRow => ({
  rank: e.rank,
  userId: e.userId,
  name: nameOf(e),
  avatar: e.avatarUrl ?? undefined,
  points: e.totalWinnings ?? 0,
  second: String(e.matches ?? 0),
  third: percent(e.winRate),
  note: wins(e.wins ?? 0),
});

export const fromTournaments = (e: TournamentRankingEntry): BoardRow => ({
  rank: e.rank,
  userId: e.userId,
  name: nameOf(e),
  avatar: e.avatarUrl ?? undefined,
  points: e.totalPrizeMoney ?? 0,
  second: String(e.tournamentsWon ?? 0),
  third: String(e.top3Finishes ?? 0),
  note: `${e.tournamentsEntered ?? 0} entered`,
});

export interface Climb {
  /** The player just above, to catch. Missing when you're first. */
  above?: BoardRow;
  /** The player just above you on the same points, when there is one. */
  level?: BoardRow;
  /** How many Morgan Points behind them. */
  behind: number;
  /** 0 to 1: how far from the player below you to the one above. */
  progress: number;
}

/**
 * Where you stand against the players next to you, from the server's
 * "around you" list (two above, you, two below). Null when you aren't in it.
 */
export function climbFrom(around: BoardRow[], myId: number | null): Climb | null {
  const at = around.findIndex((r) => r.userId === myId);
  if (myId === null || at < 0) return null;
  const me = around[at];
  const above = around.slice(0, at).reverse().find((r) => r.points > me.points);
  if (!above) return { level: at > 0 ? around[at - 1] : undefined, behind: 0, progress: 1 };
  const below = around.slice(at + 1).find((r) => r.points < me.points);
  const floor = below ? below.points : 0;
  const span = above.points - floor;
  return {
    above,
    behind: Math.max(0, Math.round(above.points - me.points)),
    progress: span > 0 ? Math.min(1, Math.max(0, (me.points - floor) / span)) : 0,
  };
}

/** "1,300" */
export const formatPoints = (n: number) => Math.round(n).toLocaleString("en");
