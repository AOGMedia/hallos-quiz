import { useMemo } from "react";
import { useMyTournaments } from "@/hooks/useTournament";
import type { MyTournamentParticipation } from "@/lib/api/tournament";
import { toAmount } from "@/lib/helpers/formatMP";

/** Everything you entered or hosted, newest first. One size everywhere, as the saved copy is shared. */
export const useMine = () => useMyTournaments(1, 100);

/** The ones you entered, by tournament. */
export function useMyEntries(): Map<string, MyTournamentParticipation> {
  const { data } = useMine();
  return useMemo(() => new Map((data?.participations ?? []).map((p) => [p.tournamentId, p])), [data]);
}

/** Won minus paid. Amounts arrive as text, so they are read as numbers first. */
export const net = (p: MyTournamentParticipation) => toAmount(p.prizeWon) - toAmount(p.tournament.entryFee);

export function totals(entries: MyTournamentParticipation[]) {
  const done = entries.filter((p) => p.tournament.status === "completed");
  return {
    finished: done.length,
    won: done.filter((p) => p.placement === 1).length,
    topThree: done.filter((p) => p.placement != null && p.placement <= 3).length,
    mp: done.reduce((sum, p) => sum + net(p), 0),
  };
}
