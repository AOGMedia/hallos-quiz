import { create } from "zustand";

/**
 * Challenges the lobby's own window is looking after: the one we sent, and the
 * counter-offer that answers it. A counter-offer also reaches us as an ordinary
 * incoming challenge, so without this the incoming pop-up would open on top of
 * the lobby's "they want to change the points" window for the same thing.
 */
interface LobbyHandles {
  ids: string[];
  add: (id: string) => void;
  clear: () => void;
}

export const useLobbyHandles = create<LobbyHandles>((set) => ({
  ids: [],
  add: (id) => set((s) => (s.ids.includes(id) ? s : { ids: [...s.ids, id] })),
  clear: () => set({ ids: [] }),
}));

/** The lobby's window already shows this one, or answers it. */
export const handledByLobby = (ids: string[], c: { challengeId: string; counterOf?: string }) =>
  ids.includes(c.challengeId) || (!!c.counterOf && ids.includes(c.counterOf));
