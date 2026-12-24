import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Climb, ClimbPlay } from "@/lib/api/climb";
import type { AiOpponent } from "@/features/ai-opponents/api";

const api = vi.hoisted(() => ({ getClimb: vi.fn(), openClimbChest: vi.fn(), wearLook: vi.fn(), getLeague: vi.fn(), getLooksOf: vi.fn() }));
vi.mock("@/lib/api/climb", () => api);
vi.mock("@/lib/socket/climbEvents", () => ({ onClimbGainScoped: () => () => {} }));
vi.mock("@/store/authStore", () => ({ getToken: () => "token" }));
vi.mock("@/features/face-off/sounds", () => ({ sounds: new Proxy({}, { get: () => () => {} }), buzz: () => {} }));

import PlaySection from "../play/PlaySection";

const opp = (key: string, nickname: string, levelLabel = "Rookie"): AiOpponent =>
  ({ key, nickname, avatarUrl: `/${key}.png`, levelLabel, level: "rookie", strong: [] }) as unknown as AiOpponent;
const OPPONENTS = [opp("zara", "Zara"), opp("kemi", "Kemi"), opp("chidi", "Chidi", "Genius")];

const play = (over: Partial<ClimbPlay> = {}): ClimbPlay => ({
  modes: [
    { id: "roulette", name: "Category roulette", line: "A surprise category every question", at: 4, rules: ["10 questions"], open: true },
    { id: "ladder", name: "Survival ladder", line: "How many AI players in a row?", at: 12, rules: ["One loss ends the climb"], open: true },
    { id: "speed", name: "Speed round", line: "5 seconds a question", at: 15, rules: ["5 seconds each"], open: false },
    { id: "sudden", name: "Sudden death", line: "One wrong answer ends it", at: 25, rules: ["Questions until someone misses"], open: false },
  ],
  ladder: { step: 1, best: 2, of: 6, next: "kemi", order: ["zara", "kemi", "tunde", "leo", "chidi", "sage"] },
  boss: { key: "chidi", week: "2026-12-21", rules: ["5 seconds a question", "Only hard questions", "Wins every tie"], beaten: false, triesLeft: 2, tries: 3, ends: new Date(Date.now() + 3 * 86_400_000).toISOString() },
  words: ["GG"],
  ...over,
});
const climb = (p: ClimbPlay | null): Climb =>
  ({ xp: 3200, level: 13, into: 200, levelXp: 250, day: "2026-12-23", play: p, missions: [], streak: { week: [] }, week: { goals: [] } }) as unknown as Climb;

const show = (p: ClimbPlay | null, onStart = vi.fn(), opponents = OPPONENTS) => {
  api.getClimb.mockResolvedValue(climb(p));
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter><PlaySection opponents={opponents} onStart={onStart} /></MemoryRouter>
    </QueryClientProvider>
  );
  return onStart;
};

beforeEach(() => Object.values(api).forEach((f) => f.mockReset()));

describe("the lobby's ways to play", () => {
  it("shows nothing while the server doesn't have them", async () => {
    show(null);
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByText("Ways to play")).toBeNull();
    expect(screen.queryByLabelText("Boss of the week")).toBeNull();
  });

  it("shows nothing when there are no AI players", async () => {
    show(play(), vi.fn(), []);
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByText("Ways to play")).toBeNull();
  });

  it("shows this week's boss with tries left, and starts a boss game from the sheet", async () => {
    const onStart = show(play());
    const boss = await screen.findByLabelText("Boss of the week");
    expect(boss).toHaveTextContent("Boss Chidi");
    expect(boss).toHaveTextContent("2 of 3 tries left today. 3 days left");
    expect(boss).toHaveTextContent("Legendary card");
    fireEvent.click(screen.getByRole("button", { name: "Take Chidi on" }));
    const sheet = screen.getByRole("dialog");
    expect(sheet).toHaveTextContent("Legendary Boss Chidi card");
    expect(sheet).toHaveTextContent("Wins every tie");
    fireEvent.click(screen.getByRole("button", { name: "Start the game" }));
    expect(onStart).toHaveBeenCalledWith(expect.objectContaining({ key: "chidi" }), { id: "boss", name: "Boss of the week" });
  });

  it("no tries left: the boss can't be started today", async () => {
    show(play({ boss: { ...play().boss, triesLeft: 0 } }));
    fireEvent.click(await screen.findByRole("button", { name: "Take Chidi on" }));
    expect(screen.getByRole("button", { name: "No tries left today" })).toBeDisabled();
  });

  it("a beaten boss points to the card", async () => {
    show(play({ boss: { ...play().boss, beaten: true } }));
    expect(await screen.findByText("You beat the boss")).toBeInTheDocument();
    expect(screen.getByText("New boss on Monday")).toBeInTheDocument();
  });

  it("an open way to play: pick an AI player, then play", async () => {
    const onStart = show(play());
    fireEvent.click(await screen.findByRole("button", { name: /Category roulette/ }));
    fireEvent.click(screen.getByRole("button", { name: /Kemi/, pressed: false }));
    fireEvent.click(screen.getByRole("button", { name: "Play Category roulette" }));
    expect(onStart).toHaveBeenCalledWith(expect.objectContaining({ key: "kemi" }), { id: "roulette", name: "Category roulette" });
  });

  it("the ladder picks who is next and shows your best climb", async () => {
    const onStart = show(play());
    expect(await screen.findByText("Best climb: 2 of 6")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Survival ladder/ }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Step 2 of 6");
    fireEvent.click(screen.getByRole("button", { name: "Play Kemi" }));
    expect(onStart).toHaveBeenCalledWith(expect.objectContaining({ key: "kemi" }), { id: "ladder", name: "Survival ladder" });
  });

  it("a locked way to play says the level and can't be started", async () => {
    const onStart = show(play());
    expect(await screen.findByText("Opens at level 15")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Speed round/ }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Opens at level 15. You are level 13.");
    expect(screen.queryByRole("button", { name: "Play Speed round" })).toBeNull();
    expect(onStart).not.toHaveBeenCalled();
  });
});
