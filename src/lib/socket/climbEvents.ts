import { getSocket } from "./socket";
import type { ClimbGain } from "@/lib/api/climb";

/**
 * Right after a finished game the server counts it (modules/quizClimb) and
 * tells every open tab of the player what it gave. Nothing polls. Scoped like
 * the other events: the returned closure removes only this handler.
 */
export const onClimbGainScoped = (cb: (gain: ClimbGain) => void): (() => void) => {
  const socket = getSocket();
  socket.on("quiz_climb", cb);
  return () => { socket.off("quiz_climb", cb); };
};
