import type { NavigateFunction } from "react-router-dom";
import { useTournamentStore } from "@/store/tournamentStore";

/** Opens a tournament's standings from anywhere in the app. */
export function goToStandings(navigate: NavigateFunction, tournamentId: string) {
  const store = useTournamentStore.getState();
  store.selectTournament(tournamentId);
  store.setView("leaderboard");
  navigate("/tournament");
}
