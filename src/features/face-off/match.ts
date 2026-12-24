import type { MatchQuestion } from "@/lib/api/lobby";
import type { AiMatchInfo } from "@/features/ai-opponents/session";
import type { Log } from "./rounds";

/** The game the lobby (or an AI challenge) left in sessionStorage for us. */
export interface StoredMatch {
  matchId: string;
  player1: { name: string; avatar: string };
  player2?: { userId?: number; name: string; avatar: string; isBot?: boolean };
  questions?: MatchQuestion[];
  challengerId?: number;
  ai?: AiMatchInfo;
  /** A type of game between people (Speed round...): its clock and rules. */
  mode?: import("@/features/ai-opponents/api").AiMode;
  finalScores?: FinalScores;
  /** Set for a tournament's knockout match. */
  tournamentId?: string;
  roundNumber?: number;
}

/** Kept so a refresh on the results screen shows the results, not a new game. */
export interface FinalScores {
  p1: number;
  p2: number;
  winnerId: number | null;
  seconds?: [number | null, number | null];
  leftEarly?: "me" | "them";
}

const LOG_KEY = "matchLog";
const read = <T,>(key: string): T | null => {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? "null") as T | null;
  } catch {
    return null;
  }
};

export const readMatch = () => read<StoredMatch>("currentMatch");
export const isOver = () => sessionStorage.getItem("matchEnded") === "true";

export function saveResult(finalScores: FinalScores) {
  sessionStorage.setItem("matchEnded", "true");
  const match = readMatch();
  if (match) sessionStorage.setItem("currentMatch", JSON.stringify({ ...match, finalScores }));
}

/** What happened on each question, so a refresh doesn't lose it. */
export const readLog = (matchId: string): Log => {
  const saved = read<{ matchId: string; log: Log }>(LOG_KEY);
  return saved?.matchId === matchId ? saved.log : {};
};
export const saveLog = (matchId: string, log: Log) => sessionStorage.setItem(LOG_KEY, JSON.stringify({ matchId, log }));

export function forgetMatch() {
  ["currentMatch", "matchEnded", LOG_KEY].forEach((k) => sessionStorage.removeItem(k));
}
