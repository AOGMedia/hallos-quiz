import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAiOpponents, getAiSummary, startAiMatch, toAiError, type AiError, type AiMatchStart, type AiModeId, type AiSummary } from "./api";

const OPPONENTS_KEY = ["quiz", "ai", "opponents"] as const;

/**
 * The AI players and this player's hourly allowance. Never throws into the
 * UI: if the request fails, the lobby simply doesn't show the AI row.
 */
export function useAiOpponents() {
  return useQuery({
    queryKey: OPPONENTS_KEY,
    queryFn: getAiOpponents,
    staleTime: 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}

export function useStartAiMatch() {
  const qc = useQueryClient();
  return useMutation<AiMatchStart, AiError, { opponentKey: string; categoryId: string | null; mode?: AiModeId }>({
    mutationFn: async ({ opponentKey, categoryId, mode }) => {
      try {
        return await startAiMatch(opponentKey, categoryId, mode);
      } catch (err) {
        throw toAiError(err);
      }
    },
    // The hourly allowance changed either way.
    onSettled: (_game, _error, vars) => {
      qc.invalidateQueries({ queryKey: OPPONENTS_KEY });
      // The boss's tries left changed.
      if (vars?.mode) qc.invalidateQueries({ queryKey: ["climb", "me"] });
    },
  });
}

/**
 * Both players' answers side by side, available once both sides are done.
 */
export function useAiSummary(matchId: string | undefined, enabled: boolean) {
  return useQuery<AiSummary, AiError>({
    queryKey: ["quiz", "ai", "summary", matchId],
    queryFn: async () => {
      try {
        return await getAiSummary(matchId as string);
      } catch (err) {
        throw toAiError(err);
      }
    },
    enabled: enabled && !!matchId,
    staleTime: Infinity,
    // The AI can still be on its last question for a few seconds after the
    // player finishes, so "still playing" is waited out (up to about a minute).
    retry: (count, err) => (err.code === "STILL_PLAYING" ? count < 40 : count < 2),
    retryDelay: 1500,
  });
}
