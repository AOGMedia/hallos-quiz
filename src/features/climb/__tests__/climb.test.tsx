import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Climb, ClimbGain as Gain } from "@/lib/api/climb";

const api = vi.hoisted(() => ({ getClimb: vi.fn(), openClimbChest: vi.fn() }));
vi.mock("@/lib/api/climb", () => api);
vi.mock("@/lib/socket/climbEvents", () => ({ onClimbGainScoped: () => () => {} }));
vi.mock("@/store/authStore", () => ({ getToken: () => "token" }));
vi.mock("@/features/face-off/sounds", () => ({ sounds: new Proxy({}, { get: () => () => {} }), buzz: () => {} }));

import Plates from "../Plates";
import ClimbGain from "../ClimbGain";
import { todoCount } from "../useClimb";
import Missions from "@/pages/Missions";
import Sidebar from "@/components/layout/Sidebar";

const week = Array.from({ length: 7 }, (_, i) => ({ day: `2026-12-2${i + 1}`, played: i < 2, today: i === 2, future: i > 2 }));
const climb = (over: Partial<Climb> = {}): Climb => ({
  xp: 620, level: 3, into: 120, levelXp: 250, day: "2026-12-23", dayEnds: new Date(Date.now() + 5 * 3_600_000).toISOString(),
  missions: [
    { id: "play3", text: "Finish 3 games", goal: 3, xp: 40, progress: 3 },
    { id: "win2", text: "Win 2 games", goal: 2, xp: 40, progress: 1 },
    { id: "run5", text: "Answer 5 in a row right", goal: 5, xp: 50, progress: 2 },
  ],
  chest: { ready: false, opened: false, xp: 50 },
  streak: { days: 4, alive: true, playedToday: false, best: 9, shields: 1, maxShields: 3, every: 7, chests: 0, chestXp: 100, week },
  week: { ends: new Date(Date.now() + 3 * 86_400_000).toISOString(), goals: [
    { id: "w1", text: "Win 15 games this week", goal: 15, xp: 200, reward: "200 XP", progress: 6, done: false },
    { id: "w2", text: "Beat 5 different AI players", goal: 5, xp: 150, reward: "150 XP", progress: 5, done: true },
    { id: "w3", text: "Play on all 7 days this week", goal: 7, xp: 250, reward: "Streak shield and 250 XP", progress: 2, done: false },
  ] },
  lastGain: null,
  ...over,
});
const allDone = (c: Climb): Climb => ({ ...c, missions: c.missions.map((m) => ({ ...m, progress: m.goal })), chest: { ...c.chest, ready: true } });

const wrap = (ui: React.ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );

beforeEach(() => { api.getClimb.mockReset(); api.openClimbChest.mockReset(); });

describe("the lobby plates", () => {
  it("show the streak, today's missions and the chest", async () => {
    api.getClimb.mockResolvedValue(climb());
    wrap(<Plates />);
    expect(await screen.findByRole("button", { name: /4 day streak\. Play today to keep it/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "1 of 3 missions done today" })).toBeInTheDocument();
    expect(screen.getByText("2 left today")).toBeInTheDocument();
    expect(screen.getByText("Finish all 3 missions")).toBeInTheDocument();
  });

  it("show nothing at all when the server can't answer, so the lobby is never held up", async () => {
    api.getClimb.mockRejectedValue(new Error("down"));
    const { container } = wrap(<Plates />);
    await waitFor(() => expect(api.getClimb).toHaveBeenCalled());
    expect(container.querySelector(".cx-plates")).toBeNull();
  });

  it("open today's missions in a window", async () => {
    api.getClimb.mockResolvedValue(climb());
    wrap(<Plates />);
    fireEvent.click(await screen.findByRole("button", { name: "1 of 3 missions done today" }));
    const dialog = screen.getByRole("dialog", { name: "Today's missions" });
    expect(within(dialog).getByText("Win 2 games")).toBeInTheDocument();
    expect(within(dialog).getByText("+50 XP")).toBeInTheDocument();
    expect(within(dialog).getAllByText("Done").length).toBeGreaterThan(0);
  });

  it("open a ready chest: tap it, and the XP inside shows", async () => {
    const ready = allDone(climb());
    api.getClimb.mockResolvedValue(ready);
    api.openClimbChest.mockResolvedValue({ opened: { kind: "daily", xp: 50, fromXp: 620, toXp: 670, levelUp: null }, state: { ...ready, chest: { ready: false, opened: true, xp: 50 }, xp: 670 } });
    wrap(<Plates />);
    fireEvent.click(await screen.findByRole("button", { name: "A chest is ready to open" }));
    fireEvent.click(screen.getByRole("button", { name: "Open the chest" }));
    await waitFor(() => expect(api.openClimbChest.mock.calls[0]?.[0]).toBe("daily"));
    expect(await screen.findByText("XP for you")).toBeInTheDocument();
    expect(screen.getByText(/Level 3, 80 XP to the next/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(await screen.findByText("Opened")).toBeInTheDocument();
  });

  it("keep the chest when opening fails, and offer to try again", async () => {
    api.getClimb.mockResolvedValue(allDone(climb()));
    api.openClimbChest.mockRejectedValue(new Error("offline"));
    wrap(<Plates />);
    fireEvent.click(await screen.findByRole("button", { name: "A chest is ready to open" }));
    fireEvent.click(screen.getByRole("button", { name: "Open the chest" }));
    expect(await screen.findByText("It didn't open")).toBeInTheDocument();
    expect(screen.getByText(/Your chest is still here/)).toBeInTheDocument();
  });
});

describe("the missions page", () => {
  it("shows the level, missions, the week and the streak with its shield", async () => {
    api.getClimb.mockResolvedValue(climb());
    wrap(<Missions />);
    expect(await screen.findByRole("heading", { name: "Level 3" })).toBeInTheDocument();
    expect(screen.getByText("Win 15 games this week")).toBeInTheDocument();
    expect(screen.getByText("6 of 15")).toBeInTheDocument();
    expect(screen.getByText(/1 streak shield\. Each saves one missed day/)).toBeInTheDocument();
    expect(screen.getByRole("listitem", { name: "Wednesday, today: not played" })).toBeInTheDocument();
    expect(screen.getByText(/never changes questions, scores or Morgan Points/)).toBeInTheDocument();
  });

  it("explains, with a picture, when it can't load", async () => {
    api.getClimb.mockRejectedValue(new Error("down"));
    wrap(<Missions />);
    expect(await screen.findByText("Your missions didn't load")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});

describe("after a game", () => {
  const gain: Gain = {
    matchId: "m1", xp: 60, fromXp: 230, toXp: 290, won: true,
    tokens: [{ t: "mission", n: 2, of: 3 }, { t: "streak", n: 5 }, { t: "level", n: 2 }],
  };

  it("shows the XP, the new level and what moved on", async () => {
    api.getClimb.mockResolvedValue(climb({ lastGain: gain }));
    wrap(<ClimbGain matchId="m1" ready />);
    expect(await screen.findByText("Level 2 reached")).toBeInTheDocument();
    expect(screen.getByText("Mission done")).toBeInTheDocument();
    expect(screen.getByText("5 day streak")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "See missions" })).toBeInTheDocument();
  });

  it("shows nothing for another game's count", async () => {
    api.getClimb.mockResolvedValue(climb({ lastGain: { ...gain, matchId: "older" } }));
    const { container } = wrap(<ClimbGain matchId="m1" ready />);
    await waitFor(() => expect(api.getClimb).toHaveBeenCalled());
    expect(container.querySelector(".cx-after")).toBeNull();
  });

  it("offers the chest when the game finished the last mission", async () => {
    api.getClimb.mockResolvedValue(allDone(climb({ lastGain: { ...gain, tokens: [{ t: "mission", n: 3, of: 3 }, { t: "chest", kind: "daily" }] } })));
    wrap(<ClimbGain matchId="m1" ready />);
    expect(await screen.findByText("All 3 missions done")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open daily chest" })).toBeInTheDocument();
  });
});

describe("the menu", () => {
  it("counts missions left and chests waiting", () => {
    expect(todoCount(climb())).toBe(2);
    expect(todoCount(allDone(climb()))).toBe(1);
    expect(todoCount(null)).toBe(0);
  });
  it("shows Missions with its number", () => {
    render(<Sidebar activeItem="missions" onNavigate={() => {}} onExit={() => {}} missionsCount={2} />);
    expect(screen.getByRole("button", { name: /Missions/ })).toHaveAttribute("aria-current", "page");
    expect(screen.getByLabelText("2 to do")).toBeInTheDocument();
  });
});
