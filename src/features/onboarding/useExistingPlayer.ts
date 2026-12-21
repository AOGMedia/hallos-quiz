import { useCallback, useState } from "react";
import { getMyUserId } from "@/lib/auth/currentUser";
import { fetchQuizProfile } from "@/lib/api/quizProfile";
import { useQuizProfileStore } from "@/store/quizProfileStore";

/** Why someone who says they have a player can't go to the lobby. */
export type Notice = "none" | "signedOut" | "failed";

export const NOTICES: Record<Notice, string> = {
  none: "You don't have a player yet. Pick a nickname and a picture to start.",
  signedOut: "You're signed out. Please sign in on Hallos again to continue.",
  failed: "We couldn't look for your player just now. Please try again.",
};

/**
 * Looks up the signed-in person's player and remembers it on this device.
 * Resolves to "found", or to why not. Only "found" may go to the lobby: the
 * app sends anyone without a player straight back here.
 */
export function useExistingPlayer() {
  const [looking, setLooking] = useState(false);

  const find = useCallback(async (): Promise<"found" | Notice> => {
    const userId = getMyUserId();
    if (!userId) return "signedOut";
    setLooking(true);
    try {
      const { profile } = await fetchQuizProfile(userId);
      if (!profile?.nickname) return "none";
      sessionStorage.setItem("userProfile", JSON.stringify({ nickname: profile.nickname, avatar: profile.avatarUrl }));
      useQuizProfileStore.getState().setProfile(profile);
      return "found";
    } catch (err) {
      // 404 is the normal answer for someone new.
      return (err as { status?: number })?.status === 404 ? "none" : "failed";
    } finally {
      setLooking(false);
    }
  }, []);

  return { find, looking };
}
