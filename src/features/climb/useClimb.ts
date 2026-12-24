import { useContext, useEffect, useState } from "react";
import { QueryClientContext, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getClimb, getLeague, getLooksOf, openClimbChest, wearLook, type ChestKind, type Climb, type ClimbGain, type LookSlot, type PlayerLook } from "@/lib/api/climb";
import { onClimbGainScoped } from "@/lib/socket/climbEvents";
import { getToken } from "@/store/authStore";

export const CLIMB_KEYS = {
  me: ["climb", "me"] as const,
  league: ["climb", "league"] as const,
  looks: (ids: number[]) => ["climb", "looks", ids.join(",")] as const,
};

/** Missions, streak and XP. Asked when shown and when the tab comes back; never on a timer. */
export const useClimb = () =>
  useQuery({
    queryKey: CLIMB_KEYS.me,
    queryFn: getClimb,
    enabled: !!getToken(),
    staleTime: 30_000,
    refetchOnWindowFocus: true,
    retry: false,
  });

/** What the game `matchId` gave, once the server has counted it (it says so over the live connection). */
export const useClimbGain = (matchId: string | null | undefined, enabled: boolean) => {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: CLIMB_KEYS.me,
    queryFn: getClimb,
    enabled: enabled && !!matchId && !!getToken(),
    staleTime: 0,
    retry: false,
  });
  useEffect(() => {
    if (!enabled || !matchId) return;
    return onClimbGainScoped((gain: ClimbGain) => {
      if (gain?.matchId === matchId) qc.invalidateQueries({ queryKey: CLIMB_KEYS.me });
    });
  }, [enabled, matchId, qc]);
  // The live message can arrive before this screen listens: ask once more shortly after.
  useEffect(() => {
    if (!enabled || !matchId) return;
    const t = window.setTimeout(() => qc.invalidateQueries({ queryKey: CLIMB_KEYS.me }), 2500);
    return () => window.clearTimeout(t);
  }, [enabled, matchId, qc]);
  const gain = q.data?.lastGain;
  return { gain: gain && gain.matchId === matchId ? gain : null, climb: q.data ?? null };
};

/** Opens a chest; the count on screen follows at once. */
export const useOpenChest = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (kind: ChestKind) => openClimbChest(kind),
    onSuccess: ({ state }) => {
      qc.setQueryData<Climb>(CLIMB_KEYS.me, (old) => ({ ...state, lastGain: old?.lastGain ?? null }));
    },
  });
};

/** Missions still to do today, plus a chest waiting: the number on the menu. */
export const todoCount = (c: Climb | null | undefined) =>
  c ? c.missions.filter((m) => m.progress < m.goal).length + (c.chest.ready ? 1 : 0) + (c.streak.chests > 0 ? 1 : 0) + ((c.collection?.roadChests ?? 0) > 0 ? 1 : 0) : 0;

/** Wear something from the locker: on screen at once, back as it was if the server says no. */
export const useWear = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ slot, name }: { slot: LookSlot; name: string }) => wearLook(slot, name),
    onMutate: ({ slot, name }) => {
      const before = qc.getQueryData<Climb>(CLIMB_KEYS.me);
      if (before?.collection) qc.setQueryData<Climb>(CLIMB_KEYS.me, { ...before, collection: { ...before.collection, look: { ...before.collection.look, [slot]: name } } });
      return { before };
    },
    onError: (_e, _v, ctx) => { if (ctx?.before) qc.setQueryData(CLIMB_KEYS.me, ctx.before); },
    onSuccess: (look) => {
      qc.setQueryData<Climb>(CLIMB_KEYS.me, (old) => (old?.collection ? { ...old, collection: { ...old.collection, look } } : old));
      qc.invalidateQueries({ queryKey: ["climb", "looks"] });
    },
  });
};

/** This week's league race: asked when the tab is open. */
export const useLeague = (enabled: boolean) =>
  useQuery({ queryKey: CLIMB_KEYS.league, queryFn: getLeague, enabled: enabled && !!getToken(), staleTime: 30_000, retry: false });

/** Level, title and frame of the players on screen, in one request. Missing players simply show none. */
export const useLooksOf = (ids: (number | null | undefined)[]) => {
  const clean = [...new Set(ids.filter((n): n is number => Number.isInteger(n) && (n as number) > 0))].sort((a, b) => a - b).slice(0, 100);
  const q = useQuery({ queryKey: CLIMB_KEYS.looks(clean), queryFn: () => getLooksOf(clean), enabled: clean.length > 0 && !!getToken(), staleTime: 5 * 60_000, retry: false });
  return (id: number | null | undefined): PlayerLook | null => (id != null ? q.data?.[String(id)] ?? null : null);
};

/**
 * Whether the server has the album (stage 4), read from what's already loaded. Asks nothing itself,
 * and is simply false where there is no query client, so it can go on any page.
 */
export const useHasAlbum = () => useLoadedClimbHas((c) => !!c?.collection);
/** Whether the server has the ways to play and reactions (stage 4b). Same rules as useHasAlbum. */
export const useHasPlay = () => useLoadedClimbHas((c) => !!c?.play);

const useLoadedClimbHas = (pick: (c: Climb | undefined) => boolean) => {
  const client = useContext(QueryClientContext);
  const read = () => pick(client?.getQueryData<Climb>(CLIMB_KEYS.me));
  const [has, setHas] = useState(read);
  useEffect(() => {
    if (!client) return;
    setHas(read());
    return client.getQueryCache().subscribe(() => setHas(read()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client]);
  return has;
};
