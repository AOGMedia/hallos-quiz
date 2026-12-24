import apiClient from "./client";

/** Missions, streak, chests and XP (server: modules/quizClimb). The server keeps the count. */

export interface ClimbMission { id: string; text: string; goal: number; xp: number; progress: number }
export interface ClimbWeekGoal { id: string; text: string; goal: number; xp: number; reward: string; progress: number; done: boolean }
export interface ClimbDay { day: string; played: boolean; today: boolean; future: boolean }

/** One thing a finished game gave, shown on the result screen. */
export type ClimbToken =
  | { t: "mission"; n: number; of: number }
  | { t: "streak"; n: number }
  | { t: "saved"; n: number }
  | { t: "shield"; n: number }
  | { t: "weekly"; id: string; text: string; reward: string }
  | { t: "level"; n: number }
  | { t: "chest"; kind: "daily" | "streak" }
  | { t: "card"; id: string; copies: number; fresh: boolean; gold: boolean }
  | { t: "set"; id: string; name: string; reward: { slot: LookSlot; name: string } }
  | { t: "trophy"; id: string }
  | { t: "mastery"; category: string; tier: string }
  | { t: "unlock"; level: number; kind: RoadKind; name: string; soon: boolean }
  | { t: "crown"; n: number }
  | { t: "ladder"; step: number; of: number; won: boolean; next?: string; top?: boolean; best?: number }
  | { t: "boss"; key: string; won: boolean; left?: number };

export type Rarity = "Common" | "Rare" | "Epic" | "Legendary";
export type LookSlot = "title" | "frame" | "board" | "entrance" | "ringtone" | "sound";
export type Look = Record<LookSlot, string>;
export type RoadKind = "badge" | "card" | "reaction" | "chest" | "title" | "entrance" | "frame" | "board" | "ringtone" | "mode" | "sound" | "crown";

/** The album, trophies, ranks, season road, locker and league tier (stage 4). */
export interface ClimbCollection {
  cards: { id: string; set: string; rarity: Rarity; how: string; chest?: boolean; copies: number }[];
  sets: { id: string; name: string; reward: { slot: LookSlot; name: string }; owned: number; of: number; done: boolean }[];
  goldAt: number;
  trophies: { id: string; got: boolean; name: string; how: string }[];
  mastery: { category: string; points: number; tier: string | null; next: { tier: string; at: number } | null; from: number }[];
  tiers: { name: string; at: number }[];
  road: { level: number; kind: RoadKind; name: string; ref: string | null; soon: boolean; got: boolean }[];
  roadChests: number;
  roadChestXp: number;
  crowns: number;
  crownXp: number;
  look: Look;
  items: Record<LookSlot, { name: string; owned: boolean; need: string | null }[]>;
  league: { tier: number; name: string; last: LeagueResult | null };
}
export interface LeagueResult { week: string; place: number; of: number; xp: number; from: number; to: number }

export interface League {
  week?: string;
  joined: boolean;
  tier: number;
  name: string;
  leagues: string[];
  ends?: string;
  moveUp?: number;
  moveDown?: number;
  rows: { userId: number; xp: number; nickname: string; avatarUrl: string | null; me: boolean }[];
  last: LeagueResult | null;
}

/** What other players show: their level, title and frame. */
export interface PlayerLook { level: number; title: string; frame: string }

export interface ClimbGain { matchId: string; xp: number; fromXp: number; toXp: number; won: boolean; tokens: ClimbToken[] }

/** One way to play against AI players, and whether your level has opened it. */
export type ModeId = "roulette" | "ladder" | "speed" | "sudden";
export interface PlayMode { id: ModeId; name: string; line: string; at: number; rules: string[]; open: boolean }
/** Ways to play, the Survival ladder, the Boss of the week and your reaction words. */
export interface ClimbPlay {
  modes: PlayMode[];
  ladder: { step: number; best: number; of: number; next: string; order: string[] };
  boss: { key: string; week: string; rules: string[]; beaten: boolean; triesLeft: number; tries: number; ends: string };
  words: string[];
}

export interface Climb {
  xp: number;
  level: number;
  into: number;
  levelXp: number;
  day: string;
  dayEnds: string;
  missions: ClimbMission[];
  chest: { ready: boolean; opened: boolean; xp: number };
  streak: {
    days: number; alive: boolean; playedToday: boolean; best: number;
    shields: number; maxShields: number; every: number;
    chests: number; chestXp: number; week: ClimbDay[];
  };
  week: { ends: string; goals: ClimbWeekGoal[] };
  lastGain?: ClimbGain | null;
  /** Missing (null) when the server's album and leagues aren't on: the app then shows stage 3 only. */
  collection?: ClimbCollection | null;
  /** Missing (null) when the server's ways to play aren't on: the lobby then shows none of them. */
  play?: ClimbPlay | null;
}

export type ChestKind = "daily" | "streak" | "road";
export interface ChestOpened {
  kind: ChestKind; xp: number; fromXp: number; toXp: number; levelUp: number | null;
  cards?: Extract<ClimbToken, { t: "card" }>[];
  extras?: ClimbToken[];
}

export const getClimb = async (): Promise<Climb> => {
  const res = await apiClient.get<{ data: Climb }>("/api/quiz/climb/me");
  return res.data.data;
};

export const openClimbChest = async (kind: ChestKind): Promise<{ opened: ChestOpened; state: Climb }> => {
  const res = await apiClient.post<{ data: { opened: ChestOpened; state: Climb } }>("/api/quiz/climb/chest", { kind });
  return res.data.data;
};

export const wearLook = async (slot: LookSlot, name: string): Promise<Look> => {
  const res = await apiClient.put<{ data: { look: Look } }>("/api/quiz/climb/look", { slot, name });
  return res.data.data.look;
};

export const getLeague = async (): Promise<League> => {
  const res = await apiClient.get<{ data: League }>("/api/quiz/climb/league");
  return res.data.data;
};

/** Level, title and frame of up to 100 players; players with none are left out. */
export const getLooksOf = async (ids: number[]): Promise<Record<string, PlayerLook>> => {
  if (!ids.length) return {};
  const res = await apiClient.get<{ data: { looks: Record<string, PlayerLook> } }>("/api/quiz/climb/looks", { params: { ids: ids.join(",") } });
  return res.data.data?.looks ?? {};
};
