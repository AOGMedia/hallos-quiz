import { joinMatch } from "@/lib/socket/emitters";
import type { AiLevel, AiMatchStart, AiMode, AiModeId, AiOpponent, AiTurns } from "./api";

/**
 * What Gameplay needs to know about an AI game, kept in the same
 * sessionStorage "currentMatch" every lobby game uses (so a refresh behaves
 * exactly like any other match). `ai` is extra: Gameplay reads it to label the
 * game, hide "Message opponent", and offer a rematch.
 */
export interface AiMatchInfo {
  key: string;
  level: AiLevel;
  categoryId: string;
  categoryName: string;
  /** Set when the game is played in turns: the player answers, then the AI. */
  turns?: AiTurns;
  /** Set for a way to play (Speed round, the boss...): its clock and rules. */
  mode?: AiMode;
}

export interface RematchRequest {
  opponentKey: string;
  /** Left out to let the player pick one first. */
  categoryId?: string;
  /** Play the same way again. */
  mode?: AiModeId;
  modeName?: string;
}

const myId = (): number | null => {
  try {
    const token = sessionStorage.getItem("auth_token");
    if (!token) return null;
    return Number(JSON.parse(atob(token.split(".")[1]))?.id) || null;
  } catch {
    return null;
  }
};

/** Stores the game and joins its socket room. Call right before navigating to /game. */
export function enterAiMatch(start: AiMatchStart) {
  const stored = sessionStorage.getItem("userProfile");
  const me = stored ? JSON.parse(stored) : { nickname: "You", avatar: "" };
  const ai: AiMatchInfo = {
    key: start.opponent.key,
    level: start.opponent.level,
    // Category roulette has no one category.
    categoryId: start.category.id ?? "",
    categoryName: start.category.name,
    turns: start.turns,
    ...(start.mode ? { mode: start.mode } : {}),
  };
  sessionStorage.removeItem("matchEnded");
  sessionStorage.setItem(
    "currentMatch",
    JSON.stringify({
      matchId: start.matchId,
      player1: { name: me.nickname, avatar: me.avatar },
      player2: { userId: start.opponent.userId, name: start.opponent.nickname, avatar: start.opponent.avatarUrl, isBot: true },
      questions: start.questions,
      // The player is always the challenger in an AI game (scores come back in that order).
      challengerId: start.challengerId ?? myId(),
      ai,
    })
  );
  joinMatch(start.matchId);
}

const LEVELS: AiLevel[] = ["rookie", "pro", "genius"];

/** The next level up, or null at the top. */
export const nextLevel = (level: AiLevel): AiLevel | null => LEVELS[LEVELS.indexOf(level) + 1] ?? null;

/** An opponent one level up, preferring one who is strong in this category. */
export function harderOpponent(opponents: AiOpponent[], current: AiMatchInfo): AiOpponent | null {
  const level = nextLevel(current.level);
  if (!level) return null;
  const pool = opponents.filter((o) => o.level === level);
  const name = current.categoryName.toLowerCase();
  return pool.find((o) => o.strong.some((s) => s.toLowerCase() === name)) ?? pool[0] ?? null;
}
