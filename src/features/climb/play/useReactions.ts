import { useCallback, useEffect, useRef, useState } from "react";
import { sendReaction } from "@/lib/socket/emitters";
import { getSocket } from "@/lib/socket/socket";
import { sounds } from "@/features/face-off/sounds";

/** How long a reaction stays up, and the gap between two of yours (the server keeps the same gap). */
const SHOW_MS = 1800;
const GAP_MS = 1500;

interface Incoming { matchId: string; from: number; word: string }

/**
 * Quick reactions in a 1v1 game: fixed words only, no typing. What you send
 * shows on your side; what they send shows on theirs. The server checks
 * every word and passes it on (modules/quizClimb/reactions.js).
 */
export function useReactions(matchId: string, myId: number | null, words: string[]) {
  const [mine, setMine] = useState<string | null>(null);
  const [theirs, setTheirs] = useState<string | null>(null);
  const [cooling, setCooling] = useState(false);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    const socket = getSocket();
    const onReaction = (d: Incoming) => {
      if (d?.matchId !== matchId || (myId !== null && Number(d.from) === myId) || typeof d.word !== "string") return;
      setTheirs(d.word);
      sounds.hop();
      later(() => setTheirs((w) => (w === d.word ? null : w)), SHOW_MS);
    };
    socket.on("quiz_reaction", onReaction);
    return () => {
      socket.off("quiz_reaction", onReaction);
    };
  }, [matchId, myId]);

  const send = useCallback((word: string) => {
    if (cooling || !words.includes(word)) return;
    sendReaction(matchId, word);
    setMine(word);
    setCooling(true);
    later(() => setCooling(false), GAP_MS);
    later(() => setMine((w) => (w === word ? null : w)), SHOW_MS);
  }, [cooling, words, matchId]);

  return { mine, theirs, send, cooling };
}
