import type { ClubId, MyClub } from "@/lib/api/clubs";

export type { ClubId };

/**
 * What each club looks like and gives. Amounts come from the server
 * (MyClub.ladder); these are only the fallback while it loads. A perk is
 * listed here only once it is live in the app.
 */
export const CLUBS: { id: ClubId; name: string; at: number; perks: string[] }[] = [
  { id: "insider", name: "Insider", at: 1000, perks: ["A purple ring and the Insider pin on your picture", "The Insider tag on your name plate"] },
  { id: "elite", name: "Elite", at: 5000, perks: ["An orange ring and the Elite pin on your picture", "The Elite tag on your name plate"] },
  { id: "royal", name: "Royal", at: 10000, perks: ["A crown on your picture, for everyone to see", "Your name in gold on your plate", "A Royal entrance in the lobby"] },
  { id: "icon", name: "Icon", at: 50000, perks: ["The Icon crown, with jewels", "A gold name plate", "Your name in gold on the leaderboard", "An Icon entrance in the lobby"] },
];

export const rankOf = (id: ClubId | null | undefined) => (id ? CLUBS.findIndex((c) => c.id === id) : -1);
export const clubById = (id: ClubId) => CLUBS.find((c) => c.id === id)!;
export const isCrowned = (id: ClubId | null | undefined) => rankOf(id) >= 2;
export const isClub = (v: unknown): v is ClubId => CLUBS.some((c) => c.id === v);

/** The amounts the server uses, falling back to the ones above. */
export const ladderOf = (me?: MyClub) =>
  CLUBS.map((c) => ({ ...c, at: me?.ladder?.find((l) => l.id === c.id)?.at ?? c.at }));

export const fmt = (n: number) => Math.round(n).toLocaleString("en");

/** Whole days left, at least 1 while any time is left. */
export const daysLeft = (iso: string, now = Date.now()) => Math.max(0, Math.ceil((Date.parse(iso) - now) / 86_400_000));
