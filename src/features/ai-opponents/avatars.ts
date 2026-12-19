import { avatars } from "@/data/gameData";

/**
 * AI players wear the quiz app's own avatars (src/assets/avatars), matched to
 * each one's name: women's names get the female avatars, men's the male ones.
 * They ship with the app, so they load instantly and work offline. Unknown
 * players keep the picture the server sent.
 */
const BY_KEY: Record<string, string | undefined> = {
  // Women
  zara: avatars[0], // pink hair, sunglasses
  kemi: avatars[2], // blue hair
  // Men
  chidi: avatars[4], // purple mohawk
  leo: avatars[1], // blond spikes
  sage: avatars[3], // green curls, big smile (Sage is a unisex name)
  tunde: avatars[5], // red locs, goatee
};

export const aiAvatar = (key: string | undefined, fallback = ""): string =>
  (key && BY_KEY[key.toLowerCase()]) || fallback;

/** The same opponent with its app avatar in place of the server's. */
export const withAppAvatar = <T extends { key?: string; avatarUrl?: string }>(o: T): T =>
  ({ ...o, avatarUrl: aiAvatar(o.key, o.avatarUrl) });
