import { useQuery } from "@tanstack/react-query";
import apiClient from "@/lib/api/client";
import { getToken } from "@/store/authStore";
import type { TypeId } from "./model";

/** One type of game, for two players (server: modules/gameTypes forPair). */
export interface PairType {
  id: TypeId;
  name: string;
  clock: number;
  rules: string[];
  /** The season road level that opens it. */
  at: number;
  /** Open for me / for the other player. Both must be true to play it. */
  mine: boolean;
  theirs: boolean;
}

export interface PairTypes { off: boolean; types: PairType[] }

export const getPairTypes = async (userId: number): Promise<PairTypes> => {
  const res = await apiClient.get<{ data: PairTypes }>(`/api/quiz/game-types/with/${userId}`);
  return res.data.data;
};

/**
 * The types of game I can play with this player. Any failure counts as
 * "switched off", so the challenge window is then exactly as it always was.
 */
export const usePairTypes = (userId: number | null | undefined) =>
  useQuery({
    queryKey: ["game-types", "with", userId],
    queryFn: () => getPairTypes(Number(userId)).catch((): PairTypes => ({ off: true, types: [] })),
    enabled: !!userId && !!getToken(),
    staleTime: 30_000,
    retry: false,
  });
