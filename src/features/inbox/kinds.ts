import type { NoteGroup, QuizNote } from "@/lib/api/inbox";

/** Which drawing a notification gets. Never a generic icon. */
export type NoteArtId = "challenge" | "missed" | "invite" | "coin" | "cup" | "club" | "clubdim" | "flame";

interface KindInfo {
  group: NoteGroup;
  art: NoteArtId;
  /** The button on an unread item. */
  action: string;
}

/**
 * Every quiz notification kind the server sends (modules/quizNotify KINDS),
 * without the "quiz." prefix. A kind added on the server before the app knows
 * it still shows, with the default look.
 */
export const KINDS: Record<string, KindInfo> = {
  challenge_missed: { group: "challenges", art: "missed", action: "Challenge back" },
  challenge_declined: { group: "challenges", art: "challenge", action: "Find someone" },
  invite_joined: { group: "challenges", art: "invite", action: "Find them" },
  match_won: { group: "money", art: "coin", action: "Open wallet" },
  tournament_started: { group: "events", art: "cup", action: "Go to the tournament" },
  tournament_prize: { group: "money", art: "cup", action: "Open wallet" },
  club_joined: { group: "money", art: "club", action: "See your club" },
  club_kept: { group: "money", art: "club", action: "See your club" },
  club_grace: { group: "money", art: "clubdim", action: "Top up" },
  club_dropped: { group: "money", art: "clubdim", action: "See the clubs" },
  streak_risk: { group: "progress", art: "flame", action: "Play a game" },
  league_result: { group: "progress", art: "cup", action: "See your league" },
};

const FALLBACK: KindInfo = { group: "events", art: "coin", action: "Open" };

export const kindOf = (note: Pick<QuizNote, "kind">): KindInfo => KINDS[note.kind.replace(/^quiz\./, "")] ?? FALLBACK;

/** The rows of the settings sheet. Only groups that have notifications today. */
export const PREF_ROWS: { id: NoteGroup; name: string; line: string }[] = [
  { id: "challenges", name: "Challenges", line: "A missed challenge, a no, or a friend joining from your invite" },
  { id: "money", name: "Money and clubs", line: "Games you win, tournament prizes, and club changes" },
  { id: "events", name: "Tournaments", line: "When a tournament you're in starts" },
  { id: "progress", name: "Streak and leagues", line: "An evening reminder when your streak would end tonight, and how your league week ended" },
];

/** Only paths inside the quiz app; anything else stays on the bell. */
export const safeRoute = (url: string | null | undefined): string | null =>
  typeof url === "string" && /^\/[a-zA-Z0-9/_\-?=&.%]*$/.test(url) && !url.startsWith("//") ? url : null;

const MIN = 60_000;

export const ago = (iso: string, now: number): string => {
  const m = Math.max(0, Math.round((now - Date.parse(iso)) / MIN));
  if (!Number.isFinite(m) || m < 1) return "Now";
  if (m < 60) return `${m}m`;
  if (m < 60 * 24) return `${Math.floor(m / 60)}h`;
  return `${Math.floor(m / 60 / 24)}d`;
};

export const dayOf = (iso: string, now: number): "Today" | "Yesterday" | "Earlier" => {
  const start = (d: number) => new Date(new Date(d).toDateString()).getTime();
  const days = Math.round((start(now) - start(Date.parse(iso))) / 86_400_000);
  return days <= 0 ? "Today" : days === 1 ? "Yesterday" : "Earlier";
};
