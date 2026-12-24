import { aiAvatar } from "@/features/ai-opponents/avatars";
import type { Rarity } from "@/lib/api/climb";

/** Card pictures. The Arena cast wear the AI players' own pictures; the rest ship with the app. */
const art = import.meta.glob("./cards/*.svg", { eager: true, import: "default" }) as Record<string, string>;
const FILE: Record<string, string> = {
  riku: "pixel-art-Riku", nova: "pixel-art-Nova", titan: "bottts-Titan", echo: "bottts-Echo", blaze: "pixel-art-Blaze", pixel: "bottts-Pixel",
  luna: "adventurer-Luna", wren: "micah-Wren", kai: "adventurer-Kai", jade: "micah-Jade", orion: "adventurer-Orion", felix: "micah-Felix",
  ivy: "lorelei-Ivy", hana: "avataaars-Hana", cleo: "lorelei-Cleo", femi: "avataaars-Femi", storm: "lorelei-Storm", yemi: "avataaars-Yemi",
};
const CAST = new Set(["zara", "kemi", "tunde", "leo", "chidi", "sage"]);

/** Boss cards ("boss-chidi") wear the same AI player's picture, in a Legendary card. */
const bossOf = (id: string) => (id.startsWith("boss-") ? id.slice(5) : null);
export const cardImg = (id: string): string => {
  const boss = bossOf(id);
  if (boss) return CAST.has(boss) ? aiAvatar(boss) : "";
  return CAST.has(id) ? aiAvatar(id) : art[`./cards/${FILE[id]}.svg`] ?? "";
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const cardName = (id: string): string => (bossOf(id) ? `Boss ${cap(bossOf(id)!)}` : cap(id));
export const RARITY_INK: Record<Rarity, string> = { Common: "#a9b4dc", Rare: "#1fbf6b", Epic: "#b794ff", Legendary: "#ffc53d" };

/** A trophy's mark and colour on its medal. */
export const TROPHY_MARK: Record<string, { mark: string; fill: string }> = {
  first: { mark: "1", fill: "#ffc53d" }, streak7: { mark: "7", fill: "#ff8c42" }, genius: { mark: "GK", fill: "#b794ff" },
  perfect: { mark: "10", fill: "#b794ff" }, cards10: { mark: "10", fill: "#1fbf6b" }, gold: { mark: "G", fill: "#ffc53d" },
  top3: { mark: "3", fill: "#ffc53d" }, master: { mark: "M", fill: "#ff8c42" }, shield: { mark: "S", fill: "#b794ff" },
  night: { mark: "N", fill: "#ffc53d" }, sweep: { mark: "6", fill: "#ff8c42" },
  boss: { mark: "B", fill: "#ff8c42" }, ladder: { mark: "L", fill: "#1fbf6b" },
};
export const TIER_INK: Record<string, string> = { Bronze: "#d08a52", Silver: "#c6cee8", Gold: "#ffc53d", Master: "#ff8c42" };
export const LEAGUE_INK = ["#d08a52", "#c6cee8", "#ffc53d", "#78aaff", "#ff8c42"];

export const KIND_LABEL: Record<string, string> = {
  badge: "Badge", card: "Card", reaction: "Quick reactions", chest: "Chest", title: "Title", entrance: "Entrance", frame: "Frame",
  board: "Game board", ringtone: "Challenge ringtone", mode: "New way to play", sound: "Sound pack", crown: "Top of the road",
};
export const KIND_LINE: Record<string, string> = {
  badge: "Shows in your badges for good. Only players from this season have it.",
  card: "A new card for your album.",
  reaction: "Quick words you can send during a game. No typing, just tap.",
  chest: "Holds a card and some XP. Open it from the season road.",
  title: "Shows under your name on your plate. Everyone you play sees it.",
  entrance: "How your side comes in when a game starts.",
  frame: "An edge around your picture. Everyone you play sees it.",
  board: "The stage behind your games. Only you see it.",
  ringtone: "The sound when a challenge comes in for you.",
  mode: "A new way to play against AI players, with its own rules. Find it in the lobby.",
  sound: "A new set of sounds for right, wrong and the clock in your games.",
  crown: "The Felix card. After this, every 500 XP earns another crown.",
};

const FRAMES: Record<string, string> = {
  "Gold edge": "inset 0 0 0 5px #ffc53d",
  "Neon line": "inset 0 0 0 3px #ff8c42, inset 0 0 0 7px #7c3aed",
  Crown: "inset 0 0 0 4px #ffc53d, inset 0 0 0 9px #ff8c42",
  Pixel: "inset 0 0 0 4px #1fbf6b, inset 0 0 0 8px #0a1230",
  Sketch: "inset 0 0 0 3px #fff, inset 0 0 0 6px #0a1230",
  Insider: "inset 0 0 0 5px #7c3aed",
  Royal: "inset 0 0 0 3px #fff, inset 0 0 0 8px #ffc53d, inset 0 0 0 12px #7c3aed",
  "Boss Hunter": "inset 0 0 0 4px #ff8c42, inset 0 0 0 8px #0a1230, inset 0 0 0 11px #ffc53d",
};
/** The box-shadow that draws a frame, or null for none. */
export const frameShadow = (name: string | null | undefined): string | null => (name && FRAMES[name]) || null;

/** The animation class for an entrance. */
export const entranceClass = (name: string) => `cx-in-${name.replace(" ", "-").toLowerCase()}`;
