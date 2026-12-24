import apiClient from "@/lib/api/client";
import type { MatchQuestion } from "@/lib/api/lobby";
import { withAppAvatar } from "./avatars";

/**
 * AI players: free practice games against an AI opponent (backend module
 * modules/quizBots, mounted at /api/quiz/ai). Games are free, never touch
 * Morgan Points, and never count toward a player's record.
 */

export type AiLevel = "rookie" | "pro" | "genius";

export interface AiOpponent {
  key: string;
  userId: number;
  nickname: string;
  avatarUrl: string;
  level: AiLevel;
  levelLabel: string;
  tagline: string;
  strong: string[];
  weak: string[];
  isBot: true;
}

export interface AiLimits {
  perHour: number;
  usedThisHour: number | null;
  remaining: number | null;
}

export interface AiOpponentsResponse {
  enabled: boolean;
  opponents: AiOpponent[];
  limits: AiLimits | null;
  free: boolean;
}

export interface AiMatchStart {
  matchId: string;
  challengeId: string;
  challengerId: number;
  startTime: string;
  /** `id` is null in Category roulette. */
  category: { id: string | null; name: string };
  questions: MatchQuestion[];
  opponent: AiOpponent;
  /** Present when the game is played in turns (an older server leaves it out). */
  turns?: AiTurns;
  /** Present when the game is a way to play (Speed round, the boss...). */
  mode?: AiMode;
}

export type AiModeId = "roulette" | "ladder" | "speed" | "sudden" | "boss";
export interface AiMode {
  id: AiModeId;
  name: string;
  /** Seconds a question. */
  clock: number;
  rules: string[];
  /** Survival ladder: this game's step (from 0) and how many steps there are. */
  step?: number;
  of?: number;
}

export interface AiTurns {
  /** How long the right answer and the AI's pick stay up before the next question. */
  revealMs: number;
}

export interface AiSummarySide {
  answer: string | null;
  correct: boolean;
  seconds: number | null;
  points: number;
  timedOut: boolean;
}

export interface AiSummaryQuestion {
  number: number;
  questionText: string;
  options: Record<string, string>;
  difficulty: string;
  correctAnswer: string;
  you: AiSummarySide;
  opponent: AiSummarySide;
}

export interface AiSummary {
  matchId: string;
  status: string;
  endedBy: "completed" | "you_left" | "opponent_left";
  winnerId: number | null;
  you: { userId: number; score: number };
  opponent: AiOpponent & { score: number };
  questions: AiSummaryQuestion[];
}

/** Every reason the server gives for not starting a game, plus our own for no connection. */
export type AiErrorCode =
  | "AI_OFF"
  | "AI_BUSY"
  | "HOURLY_LIMIT"
  | "TOO_FAST"
  | "IN_MATCH"
  | "THIN_CATEGORY"
  | "BAD_CATEGORY"
  | "UNKNOWN_OPPONENT"
  | "STILL_PLAYING"
  | "MATCH_NOT_FOUND"
  | "BAD_MODE"
  | "MODE_LOCKED"
  | "BOSS_TRIES"
  | "BOSS_BEATEN"
  | "OFFLINE"
  | "UNEXPECTED";

export interface AiError {
  code: AiErrorCode;
  message: string;
  retryAfterSeconds?: number;
  status?: number;
}

const KNOWN = new Set<AiErrorCode>([
  "AI_OFF", "AI_BUSY", "HOURLY_LIMIT", "TOO_FAST", "IN_MATCH", "THIN_CATEGORY", "BAD_CATEGORY",
  "UNKNOWN_OPPONENT", "STILL_PLAYING", "MATCH_NOT_FOUND", "BAD_MODE", "MODE_LOCKED", "BOSS_TRIES", "BOSS_BEATEN",
]);

/** Turns whatever the API client rejected with into a code the UI can show a screen for. */
export function toAiError(err: unknown): AiError {
  const e = err as { status?: number; message?: string; response?: { status?: number; data?: Record<string, unknown> } };
  const data = (e?.response?.data ?? {}) as { code?: string; message?: string; retryAfterSeconds?: number };
  const status = e?.response?.status ?? e?.status;
  if (status === undefined && typeof navigator !== "undefined" && navigator.onLine === false) {
    return { code: "OFFLINE", message: "You're offline. Check your connection and try again." };
  }
  const code = KNOWN.has(data.code as AiErrorCode) ? (data.code as AiErrorCode) : "UNEXPECTED";
  return {
    code,
    message: data.message || "We couldn't start this game. Please try again.",
    retryAfterSeconds: typeof data.retryAfterSeconds === "number" ? data.retryAfterSeconds : undefined,
    status,
  };
}

// AI players are shown with the app's own avatars (see avatars.ts), applied here once.

export async function getAiOpponents(): Promise<AiOpponentsResponse> {
  const { data } = await apiClient.get("/api/quiz/ai/opponents");
  const res = data.data as AiOpponentsResponse;
  return { ...res, opponents: (res.opponents ?? []).map(withAppAvatar) };
}

export async function startAiMatch(opponentKey: string, categoryId: string | null, mode?: AiModeId): Promise<AiMatchStart> {
  const body = mode ? { opponentKey, categoryId, turns: true, mode } : { opponentKey, categoryId, turns: true };
  const { data } = await apiClient.post("/api/quiz/ai/matches", body);
  const res = data.data as AiMatchStart;
  return { ...res, opponent: withAppAvatar(res.opponent) };
}

export async function getAiSummary(matchId: string): Promise<AiSummary> {
  const { data } = await apiClient.get(`/api/quiz/ai/matches/${matchId}/summary`);
  const res = data.data as AiSummary;
  return { ...res, opponent: withAppAvatar(res.opponent) };
}
