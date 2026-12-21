import type { TournamentFormat } from "@/lib/api/tournament";
import type { RoundQuestion } from "@/lib/socket/events";

/** The round TournamentWatcher (or the "join now" bar) left for the play screen. */
export interface StoredRound {
  tournamentId: string;
  roundNumber: number;
  format: TournamentFormat;
  questions: RoundQuestion[];
  timeLimit?: number;
}

/** A round you skip, because the number of players is odd. */
export interface StoredBye {
  tournamentId: string;
  roundNumber: number;
}

const ROUND = "currentTournamentRound";
const BYE = "currentTournamentBye";
const STARTED = "tournamentRoundStarted";

function read<T>(key: string): T | null {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? "null") as T | null;
  } catch {
    return null;
  }
}

export const readRound = () => read<StoredRound>(ROUND);
export const readBye = () => read<StoredBye>(BYE);
export const forgetRound = () => sessionStorage.removeItem(ROUND);

const nameOf = (r: StoredRound) => `${r.tournamentId}:${r.roundNumber}`;
/** Remembered from the first answer, so a refresh knows to pick up where you were. */
export const markStarted = (r: StoredRound) => sessionStorage.setItem(STARTED, nameOf(r));
export const wasStarted = (r: StoredRound) => sessionStorage.getItem(STARTED) === nameOf(r);
