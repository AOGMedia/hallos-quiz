import apiClient from "./client";

/** Morgan clubs (server: modules/quizClubs). The server decides who is in which club. */

export type ClubId = "insider" | "elite" | "royal" | "icon";

export interface MyClub {
  club: ClubId | null;
  balance: number;
  /** Below their club: they keep it until `until` if they get `need` MP back. */
  grace: { until: string; need: number } | null;
  next: { id: ClubId; at: number; need: number } | null;
  ladder: { id: ClubId; name: string; at: number }[];
  graceDays: number;
}

export const getMyClub = async (): Promise<MyClub> => {
  const res = await apiClient.get<{ data: MyClub }>("/api/quiz/clubs/me");
  return res.data.data;
};

/** Clubs of up to 100 players; players without a club are left out. */
export const getClubsOf = async (ids: number[]): Promise<Record<string, ClubId>> => {
  if (!ids.length) return {};
  const res = await apiClient.get<{ data: { clubs: Record<string, ClubId> } }>("/api/quiz/clubs", { params: { ids: ids.join(",") } });
  return res.data.data?.clubs ?? {};
};
