import { create } from "zustand";
import { persist } from "zustand/middleware";
import { soundEngine } from "@/lib/soundEngine";

/**
 * The sounds the player wears (Your look): their challenge ringtone and game sound pack.
 * Kept on this device too, so the right ring plays before the server has answered.
 * The defaults are the sounds the app always had.
 */
interface LookState {
  ring: string;
  pack: string;
  setSounds: (ring: string, pack: string) => void;
}

export const useLookStore = create<LookState>()(
  persist(
    (set) => ({
      ring: "Arena bell",
      pack: "Standard",
      setSounds: (ring, pack) => set({ ring, pack }),
    }),
    { name: "quiz-look", partialize: (s) => ({ ring: s.ring, pack: s.pack }) }
  )
);

// The sound engine lives outside React: keep its ringtone in step with the store.
soundEngine.ringStyle = useLookStore.getState().ring;
useLookStore.subscribe((s) => { soundEngine.ringStyle = s.ring; });
