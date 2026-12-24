import { getSocket } from "./socket";
import type { QuizNote } from "@/lib/api/inbox";

/**
 * The server pushes a notification to every open tab of the person the moment
 * it happens (modules/quizNotify). Nothing polls: this event, plus a count
 * fetched when the app opens or comes back into focus, keeps the bell right.
 * Scoped like chatEvents: the returned closure removes only this handler.
 */
export const onQuizNotificationScoped = (cb: (note: QuizNote) => void): (() => void) => {
  const socket = getSocket();
  socket.on("quiz_notification", cb);
  return () => { socket.off("quiz_notification", cb); };
};
