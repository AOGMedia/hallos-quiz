import { useEffect } from "react";
import type { TournamentParticipant, TournamentStatus } from "@/lib/api/tournament";
import { getMyUserId } from "@/lib/auth/currentUser";
import { joinTournament, leaveTournament } from "@/lib/socket/tournamentEmitters";

/**
 * Players still in a live tournament hear its news here. Leaving the page keeps
 * it on: TournamentWatcher drops it once they are out. Everyone else must not
 * be in the room, or the next round's start would pull them into the game.
 * They follow along from the standings, which refresh by themselves.
 */
export function useRoom(id: string, status: TournamentStatus | undefined, participants: Pick<TournamentParticipant, "userId" | "status">[] | undefined) {
  const me = participants?.find((p) => p.userId === getMyUserId());
  const playing = me ? me.status !== "eliminated" : participants ? false : undefined;
  useEffect(() => {
    if (!id || status !== "in_progress" || playing === undefined) return;
    if (playing) {
      sessionStorage.setItem("currentTournamentId", id); // rejoined after a reconnect (socket.ts)
      joinTournament(id);
    } else {
      leaveTournament(id);
      if (sessionStorage.getItem("currentTournamentId") === id) sessionStorage.removeItem("currentTournamentId");
    }
  }, [id, status, playing]);
}
