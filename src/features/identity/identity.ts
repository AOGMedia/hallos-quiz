import { DICEBEAR_STYLES, getAvatarUrl, type DiceBearStyle } from "@/lib/api/quizProfile";

/** The server's rule for nicknames. */
export const NICKNAME_RULE = /^[a-zA-Z0-9_]{3,30}$/;

const TWO_WEEKS_MS = 14 * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Days until the nickname can change again (it can change once every two weeks). 0 when it can now. */
export function daysUntilNicknameChange(changedAt: string | null | undefined, now = Date.now()): number {
  if (!changedAt) return 0;
  const left = TWO_WEEKS_MS - (now - new Date(changedAt).getTime());
  return left > 0 ? Math.ceil(left / DAY_MS) : 0;
}

/** Which picture style a saved picture uses (the default when it isn't one of them). */
export const styleOf = (avatarUrl: string | undefined): DiceBearStyle =>
  DICEBEAR_STYLES.find((s) => avatarUrl?.includes(`/${s}/`)) ?? "avataaars";

export const STYLE_NAMES: Record<DiceBearStyle, string> = {
  avataaars: "Cartoon",
  "pixel-art": "Pixel",
  bottts: "Robot",
  lorelei: "Sketch",
  micah: "Flat",
  adventurer: "Adventurer",
};

/**
 * Seeds for the pictures on offer, so every one in a style looks different.
 * The cartoon ones are hand-picked: many random cartoon faces are crying or ill.
 */
export const SEEDS = {
  cartoon: ["Coco", "Pere", "Amber", "Yemi", "Poppy", "Leo", "Hana", "Wale", "Iris", "Femi", "Kira", "Jasper"],
  other: ["Felix", "Aneka", "Zara", "Koda", "Milo", "Luna", "Blaze", "Nova", "Riku", "Sage", "Orion", "Kai"],
};

/** The pictures offered for one style: twelve, the first made from the player's name. */
export const pictureChoices = (name: string, style: DiceBearStyle): string[] =>
  [name, ...SEEDS[style === "avataaars" ? "cartoon" : "other"].filter((s) => s.toLowerCase() !== name.toLowerCase())]
    .slice(0, 12)
    .map((seed) => getAvatarUrl(seed, style));

const MORE = [
  "Ivy", "Titan", "Echo", "Pixel", "Storm", "Ash", "Ember", "Frost", "Vex", "Nyx", "Cleo", "Dusk",
  "Wren", "Ada", "Bola", "Dayo", "Efe", "Gozie", "Ike", "Jade", "Kito", "Lola", "Maya", "Nia",
  "Obi", "Remi", "Sade", "Tari", "Uche", "Vera", "Zuri", "Bruno", "Dexter", "Ella", "Finn", "Gigi",
  "Hugo", "Max", "Nala", "Oscar", "Rex", "Skye", "Toby", "Una", "Vito", "Willow", "Xena", "Yusuf",
];

/** Keeps the cartoon ones cheerful; the other styles have no such faces to avoid. */
const CHEERFUL = "&mouth=default,smile,twinkle&eyes=default,happy,wink,surprised&eyebrows=default,defaultNatural,raisedExcited,raisedExcitedNatural";

/** The pictures a new player starts with in one style: twelve. */
export const starterPictures = (style: DiceBearStyle): string[] =>
  SEEDS[style === "avataaars" ? "cartoon" : "other"].map((seed) => getAvatarUrl(seed, style));

/** Every picture on offer in one style, the starters first. */
export const allPictures = (style: DiceBearStyle): string[] => [
  ...starterPictures(style),
  ...MORE.map((seed) => getAvatarUrl(seed, style) + (style === "avataaars" ? CHEERFUL : "")),
];

/** Puts the picture in use at the front when it isn't one of those shown. */
export const withCurrent = (pictures: string[], current: string): string[] =>
  !current || pictures.includes(current) ? pictures : [current, ...pictures.slice(0, -1)];

/** "2 hours ago", "yesterday", "3 days ago": for the last match. */
export function timeAgo(iso: string | null | undefined, now = Date.now()): string | null {
  if (!iso) return null;
  const ms = now - new Date(iso).getTime();
  if (!Number.isFinite(ms) || ms < 0) return null;
  const min = Math.floor(ms / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} ${min === 1 ? "minute" : "minutes"} ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} ${h === 1 ? "hour" : "hours"} ago`;
  const d = Math.floor(h / 24);
  if (d === 1) return "yesterday";
  if (d < 30) return `${d} days ago`;
  const m = Math.floor(d / 30);
  return m < 12 ? `${m} ${m === 1 ? "month" : "months"} ago` : "over a year ago";
}
