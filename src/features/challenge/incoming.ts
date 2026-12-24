import type { Challenge } from "@/lib/api/lobby";
import type { IncomingChallengePayload } from "@/lib/socket/events";

/** How often the app asks whether anyone is challenging this player. */
export const CHECK_EVERY_MS = 6000;

export const msLeft = (c: IncomingChallengePayload) => new Date(c.expiresAt).getTime() - Date.now();

/** A challenge from the server's list, in the shape the live message has. */
export function fromBoard(c: Challenge): IncomingChallengePayload | null {
  if (!c.challengerId) return null;
  return {
    challengeId: c.id,
    challenger: { userId: c.challengerId, nickname: c.challengerNickname || "A player", avatarUrl: c.challengerAvatar ?? "", chutaBalance: 0 },
    categoryName: c.categoryName,
    wagerAmount: Number(c.wagerAmount) || 0,
    expiresAt: c.expiresAt,
    ...(c.gameType ? { gameType: c.gameType } : {}),
  };
}
