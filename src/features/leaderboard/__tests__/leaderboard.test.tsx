import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Leaderboard from "@/pages/Leaderboard";
import { climbFrom, fromOverall, type BoardRow } from "../rows";

const ME = 48;
const entry = (rank: number, userId: number, name: string, mp: number) => ({
  rank, userId, nickname: name, avatarUrl: null, totalWinnings: mp, lobbyWinnings: mp, tournamentPrizes: 0,
  lobbyStats: { matches: 20, wins: 10 + rank, winRate: 60 }, tournamentStats: { entered: 0, won: 0, top3: 0 },
});
const top = Array.from({ length: 25 }, (_, i) => entry(i + 1, 1000 + i, `Player${i + 1}`, 10000 - i * 100));
const around = [entry(46, 46, "Bolaji", 1420), entry(47, 47, "QuizNinja", 1360), entry(48, ME, "Ada", 1300), entry(49, 49, "Ife", 1240), entry(50, 50, "Tobi", 1190)];

const q = vi.hoisted(() => ({ global: {} as Record<string, unknown>, lobby: {} as Record<string, unknown>, tour: {} as Record<string, unknown> }));
vi.mock("@/hooks/useLeaderboard", () => ({
  useGlobalLeaderboard: () => q.global,
  useLobbyLeaderboard: () => q.lobby,
  useTournamentLeaderboard: () => q.tour,
}));
vi.mock("@/lib/auth/currentUser", () => ({ getMyUserId: () => 48 }));
vi.mock("@/store/quizProfileStore", () => ({
  useQuizProfileStore: (pick: (s: unknown) => unknown) => pick({ profile: { nickname: "Ada", avatarUrl: "" } }),
}));

beforeEach(() => {
  q.global = { data: { rankings: top, userRank: ME, totalPlayers: 2310, around }, isLoading: false, isError: false, refetch: vi.fn() };
  q.lobby = { data: { rankings: top.map((e) => ({ ...e, matches: 30, wins: 12, winRate: 40 })) }, isLoading: false, isError: false, refetch: vi.fn() };
  q.tour = { data: { rankings: [] }, isLoading: false, isError: false, refetch: vi.fn() };
});

vi.mock("@/lib/api/clubs", () => ({ getMyClub: vi.fn().mockRejectedValue(new Error("off")), getClubsOf: vi.fn().mockResolvedValue({}) }));
const page = () => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter><Leaderboard /></MemoryRouter></QueryClientProvider>);
const rows = () => screen.getAllByRole("row").slice(1);

describe("the leaderboard", () => {
  it("shows the top three, your place, and how far the next player is", () => {
    page();
    const podium = screen.getByRole("region", { name: "Top three" });
    expect(within(podium).getByText("Player1")).toBeInTheDocument();
    expect(within(podium).getByLabelText("Number 1")).toBeInTheDocument();
    const me = screen.getByRole("region", { name: "Your place" });
    expect(within(me).getByText("#48")).toBeInTheDocument();
    expect(within(me).getByText("60 MP behind QuizNinja")).toBeInTheDocument();
    expect(within(me).getByText("Closing in on #47")).toBeInTheDocument();
  });

  it("lists ten, then the players around you with your own line marked", () => {
    page();
    expect(rows()).toHaveLength(15);
    expect(screen.getByText("Around you")).toBeInTheDocument();
    const mine = rows().find((r) => r.classList.contains("mine"))!;
    expect(within(mine).getByText("You")).toBeInTheDocument();
    expect(within(mine).getByText("1,300")).toBeInTheDocument();
  });

  it("shows more players on request, and stops when everyone is shown", () => {
    page();
    fireEvent.click(screen.getByRole("button", { name: "Show more players" }));
    fireEvent.click(screen.getByRole("button", { name: "Show more players" }));
    expect(screen.queryByRole("button", { name: "Show more players" })).toBeNull();
    expect(rows()).toHaveLength(25 + 5);
  });

  it("switches lists, each with its own columns, and an empty one says so with a picture", () => {
    page();
    fireEvent.click(screen.getByRole("tab", { name: "Matches" }));
    expect(screen.getByRole("columnheader", { name: "Won in matches" })).toBeInTheDocument();
    expect(screen.queryByText("Around you")).toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "Tournaments" }));
    expect(screen.getByText("No tournaments finished yet")).toBeInTheDocument();
    expect(document.querySelector(".lb-none svg.art")).not.toBeNull();
  });

  it("a list that fails to load offers to try again", () => {
    const refetch = vi.fn();
    q.global = { data: undefined, isLoading: false, isError: true, refetch };
    page();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(refetch).toHaveBeenCalled();
  });

  it("level on points with the players above is not top of the board", () => {
    const level = [entry(3, 30, "Zara", 0), entry(4, 40, "Kofi", 0), entry(5, ME, "Me", 0)];
    q.global = { data: { rankings: top, userRank: 5, totalPlayers: 2310, around: level }, isLoading: false, isError: false, refetch: vi.fn() };
    page();
    expect(screen.queryByText("You're top of the board")).toBeNull();
    expect(screen.getByText("Level with Kofi")).toBeInTheDocument();
  });

  it("someone not on the board yet is told how to get there", () => {
    q.global = { data: { rankings: top, userRank: null, totalPlayers: 2310, around: [] }, isLoading: false, isError: false, refetch: vi.fn() };
    page();
    expect(screen.getByText("You're not on the board yet")).toBeInTheDocument();
  });
});

describe("where you stand", () => {
  const r = (rank: number, userId: number, points: number) => ({ ...fromOverall(entry(rank, userId, `P${userId}`, points)) }) as BoardRow;

  it("first place has nobody to catch", () => {
    expect(climbFrom([r(1, ME, 900), r(2, 2, 800)], ME)).toEqual({ behind: 0, progress: 1 });
  });

  it("a level score above isn't someone to catch: the next higher one is", () => {
    const c = climbFrom([r(5, 5, 1500), r(6, 6, 1300), r(7, ME, 1300), r(8, 8, 1100)], ME)!;
    expect(c.above?.userId).toBe(5);
    expect(c.behind).toBe(200);
    expect(c.progress).toBeCloseTo(0.5);
  });

  it("not in the list: nothing to show", () => {
    expect(climbFrom([r(1, 1, 10)], ME)).toBeNull();
    expect(climbFrom([], null)).toBeNull();
  });
});
