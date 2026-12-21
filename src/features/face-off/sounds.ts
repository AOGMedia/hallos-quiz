import { soundEngine } from "@/lib/soundEngine";

/** The sounds of a head-to-head game, the same against a person or an AI player. */
const play = (notes: Parameters<typeof soundEngine.tone>[0][]) => notes.forEach((n) => soundEngine.tone(n));

export const sounds = {
  tap: () => play([{ hz: 240, secs: 0.07, wave: "square", volume: 0.07 }]),
  hop: () => play([{ hz: 520, secs: 0.05, wave: "sine", volume: 0.07 }]),
  land: () => play([{ hz: 330, to: 220, secs: 0.1 }]),
  right: () => play([{ hz: 659 }, { hz: 880, at: 0.09 }, { hz: 1175, at: 0.18, secs: 0.25 }]),
  wrong: () => play([{ hz: 220, to: 110, secs: 0.28, wave: "sawtooth", volume: 0.07 }]),
  tick: () => play([{ hz: 1000, secs: 0.06, wave: "sine", volume: 0.1 }]),
  count: () => play([{ hz: 440, secs: 0.16, wave: "square", volume: 0.06 }]),
  go: () => play([{ hz: 880, secs: 0.35, wave: "square", volume: 0.07 }]),
  win: () => play([523, 659, 784, 1047].map((hz, i) => ({ hz, at: i * 0.12, secs: 0.3 }))),
  lose: () => play([392, 330, 262].map((hz, i) => ({ hz, at: i * 0.17, secs: 0.3 }))),
};

export const buzz = (pattern: number | number[]) => {
  // Browsers refuse it until the player has touched the page (after a refresh, say).
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* not supported */
  }
};
