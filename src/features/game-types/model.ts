/**
 * The special types of game (ways to play) and how each one looks.
 * Rules live on the server (Hallos-Latest modules/quizBots/modes.js); this is
 * only what players see. A game without one of these types looks as it always did.
 */
export type TypeId = "roulette" | "speed" | "sudden";

export interface GameTypeInfo {
  id: TypeId;
  name: string;
  /** One line, for the picker. */
  line: string;
}

export const TYPES: Record<TypeId, GameTypeInfo> = {
  roulette: { id: "roulette", name: "Category roulette", line: "A surprise category every question" },
  speed: { id: "speed", name: "Speed round", line: "5 seconds. Fast answers score double" },
  sudden: { id: "sudden", name: "Sudden death", line: "Miss one alone and you're out" },
};

export const isType = (id: unknown): id is TypeId => typeof id === "string" && id in TYPES;

/** Speed round: answered within this many seconds scores double speed points (server: SPEED_FAST_S). */
export const SPEED_BONUS_S = 3;
