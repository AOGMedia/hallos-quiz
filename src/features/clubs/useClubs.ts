import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getClubsOf, getMyClub } from "@/lib/api/clubs";
import { getToken } from "@/store/authStore";
import { isClub, type ClubId } from "./model";

export const CLUB_KEYS = {
  me: ["clubs", "me"] as const,
  of: (ids: number[]) => ["clubs", "of", ids.join(",")] as const,
};

/** Your club. Asked when it's shown and when the tab comes back; never on a timer. */
export const useMyClub = () =>
  useQuery({
    queryKey: CLUB_KEYS.me,
    queryFn: getMyClub,
    enabled: !!getToken(),
    staleTime: 60_000,
    refetchOnWindowFocus: true,
    retry: false,
  });

/** After MP moves (buying, a game), the server re-checks; ask again a little later. */
export const useRefreshMyClub = () => {
  const qc = useQueryClient();
  return () => window.setTimeout(() => qc.invalidateQueries({ queryKey: CLUB_KEYS.me }), 4000);
};

/** Clubs of the players on screen, in one request. Players without a club are simply missing. */
export const useClubsOf = (ids: (number | null | undefined)[]) => {
  const clean = [...new Set(ids.filter((n): n is number => Number.isInteger(n) && (n as number) > 0))].sort((a, b) => a - b).slice(0, 100);
  const q = useQuery({
    queryKey: CLUB_KEYS.of(clean),
    queryFn: () => getClubsOf(clean),
    enabled: clean.length > 0,
    staleTime: 5 * 60_000,
    retry: false,
  });
  return (id: number | null | undefined): ClubId | null => {
    const c = id != null ? q.data?.[String(id)] : undefined;
    return isClub(c) ? c : null;
  };
};
