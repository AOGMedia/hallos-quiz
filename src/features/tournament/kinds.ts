import type { TournamentFormat } from "@/lib/api/tournament";

export const KINDS: TournamentFormat[] = ["classic", "speed_run", "knockout", "battle_royale"];

/** How each kind is won, in a sentence. Mirrors the server (tournamentService). */
export const HOW: Record<TournamentFormat, string> = {
  classic: "Everyone answers the same questions. The highest score wins, and time only breaks a tie.",
  speed_run: "Everyone answers the same questions, and quick right answers score extra. The highest score wins, and the faster player wins a tie.",
  knockout: "One against one. Lose and you are out. With an odd number of players, someone gets a free pass to the next round.",
  battle_royale: "Everyone plays each round, and the lowest scorers drop out until one champion is left.",
};

/** The host picks how many rounds these have. The others depend on how many people join. */
export const hasSetRounds = (kind: TournamentFormat) => kind === "classic" || kind === "speed_run";

/** Losing a round puts you out. */
export const knocksOut = (kind?: TournamentFormat) => kind === "knockout" || kind === "battle_royale";
