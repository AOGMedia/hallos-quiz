import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Climb, ClimbCollection, LookSlot } from "@/lib/api/climb";

const api = vi.hoisted(() => ({
  getClimb: vi.fn(), openClimbChest: vi.fn(), wearLook: vi.fn(), getLeague: vi.fn(), getLooksOf: vi.fn(),
}));
vi.mock("@/lib/api/climb", () => api);
vi.mock("@/lib/socket/climbEvents", () => ({ onClimbGainScoped: () => () => {} }));
vi.mock("@/store/authStore", () => ({ getToken: () => "token" }));
vi.mock("@/features/face-off/sounds", () => ({ sounds: new Proxy({}, { get: () => () => {} }), buzz: () => {} }));

import Missions from "@/pages/Missions";
import Plates from "../Plates";
import ClimbGain from "../ClimbGain";
import { soundEngine } from "@/lib/soundEngine";
import { useLookStore } from "@/store/lookStore";

const week = Array.from({ length: 7 }, (_, i) => ({ day: `2026-12-2${i + 1}`, played: i < 2, today: i === 2, future: i > 2 }));
const items = (slot: LookSlot, list: [string, boolean, string | null][]) => [slot, list.map(([name, owned, need]) => ({ name, owned, need }))];

const collection = (over: Partial<ClimbCollection> = {}): ClimbCollection => ({
  cards: [
    { id: "zara", set: "cast", rarity: "Common", how: "Beat Zara", copies: 1 },
    { id: "kemi", set: "cast", rarity: "Rare", how: "Beat Kemi", copies: 3 },
    { id: "riku", set: "pixel", rarity: "Common", how: "Chests", chest: true, copies: 0 },
  ],
  sets: [
    { id: "cast", name: "Arena cast", reward: { slot: "title", name: "Cast Collector" }, owned: 2, of: 2, done: true },
    { id: "pixel", name: "Pixel crew", reward: { slot: "frame", name: "Pixel" }, owned: 0, of: 1, done: false },
  ],
  goldAt: 3,
  trophies: [
    { id: "first", got: true, name: "First win", how: "Win your first game" },
    { id: "night", got: false, name: "Hidden", how: "Hidden until you earn it" },
  ],
  mastery: [{ category: "Science", points: 25, tier: "Bronze", next: { tier: "Silver", at: 60 }, from: 20 }],
  tiers: [{ name: "Bronze", at: 20 }, { name: "Silver", at: 60 }, { name: "Gold", at: 150 }, { name: "Master", at: 300 }],
  road: [
    { level: 1, kind: "badge", name: "Season 1 badge", ref: null, soon: false, got: true },
    { level: 2, kind: "card", name: "Wren", ref: "wren", soon: false, got: true },
    { level: 3, kind: "reaction", name: "Good one, Wow", ref: null, soon: true, got: true },
    { level: 4, kind: "mode", name: "Category roulette", ref: null, soon: true, got: false },
    { level: 5, kind: "title", name: "Night Owl", ref: null, soon: false, got: false },
  ],
  roadChests: 0, roadChestXp: 50, crowns: 0, crownXp: 500,
  look: { title: "Rookie", frame: "None", board: "Classic", entrance: "Classic", ringtone: "Arena bell", sound: "Standard" },
  items: Object.fromEntries([
    items("title", [["Rookie", true, null], ["Night Owl", false, "Level 5"], ["Cast Collector", true, "Finish Arena cast"]]),
    items("frame", [["None", true, null], ["Gold edge", false, "Level 8"]]),
    items("board", [["Classic", true, null]]),
    items("entrance", [["Classic", true, null]]),
    items("ringtone", [["Arena bell", true, null], ["Rising call", false, "Level 13"]]),
    items("sound", [["Standard", true, null]]),
  ]) as ClimbCollection["items"],
  league: { tier: 1, name: "Silver", last: null },
  ...over,
});

const climb = (over: Partial<Climb> = {}): Climb => ({
  xp: 620, level: 3, into: 120, levelXp: 250, day: "2026-12-23", dayEnds: new Date(Date.now() + 5 * 3_600_000).toISOString(),
  missions: [
    { id: "play3", text: "Finish 3 games", goal: 3, xp: 40, progress: 3 },
    { id: "win2", text: "Win 2 games", goal: 2, xp: 40, progress: 1 },
    { id: "run5", text: "Answer 5 in a row right", goal: 5, xp: 50, progress: 2 },
  ],
  chest: { ready: false, opened: false, xp: 50 },
  streak: { days: 4, alive: true, playedToday: false, best: 9, shields: 1, maxShields: 3, every: 7, chests: 0, chestXp: 100, week },
  week: { ends: new Date(Date.now() + 3 * 86_400_000).toISOString(), goals: [] },
  lastGain: null,
  collection: collection(),
  ...over,
});

const wrap = (ui: React.ReactNode, at = "/missions") =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[at]}>{ui}</MemoryRouter>
    </QueryClientProvider>
  );

beforeEach(() => {
  Object.values(api).forEach((f) => f.mockReset());
  useLookStore.setState({ ring: "Arena bell", pack: "Standard" });
});

describe("the missions page with the album", () => {
  it("shows only today's missions, as before, when the server has no album", async () => {
    api.getClimb.mockResolvedValue(climb({ collection: null }));
    wrap(<Missions />);
    expect(await screen.findByText("Today's missions")).toBeInTheDocument();
    expect(screen.queryByRole("tablist")).toBeNull();
  });

  it("has six tabs and shows the next stop on the road", async () => {
    api.getClimb.mockResolvedValue(climb());
    wrap(<Missions />);
    const tabs = await screen.findByRole("tablist", { name: "Missions" });
    expect(within(tabs).getAllByRole("tab").map((t) => t.textContent?.replace(/\d+$/, ""))).toEqual(["Today", "Season", "League", "Album", "Badges", "Your look"]);
    expect(screen.getByText("Next at level 4")).toBeInTheDocument();
    expect(screen.getByText("Category roulette")).toBeInTheDocument();
  });

  it("opens the tab named in the link, so the league notification lands on the league", async () => {
    api.getClimb.mockResolvedValue(climb());
    api.getLeague.mockResolvedValue({ joined: false, tier: 1, name: "Silver", leagues: ["Bronze", "Silver", "Gold", "Diamond", "Legend"], rows: [], last: null });
    wrap(<Missions />, "/missions?tab=league");
    expect(await screen.findByText("Play a game to join this week's race")).toBeInTheDocument();
  });

  it("season road: stops coming in the next update say so", async () => {
    api.getClimb.mockResolvedValue(climb());
    wrap(<Missions />, "/missions?tab=season");
    expect(await screen.findByRole("listitem", { name: "Level 4: Category roulette, coming soon" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("listitem", { name: "Level 5: Night Owl" }));
    const d = screen.getByRole("dialog", { name: "Level 5" });
    expect(within(d).getByText(/Reach level 5 to unlock it/)).toBeInTheDocument();
  });

  it("season road: a waiting chest opens and shows the card inside", async () => {
    const c = climb({ collection: collection({ roadChests: 1 }) });
    api.getClimb.mockResolvedValue(c);
    const after = climb({ collection: collection({ cards: [...collection().cards.slice(0, 2), { id: "riku", set: "pixel", rarity: "Common", how: "Chests", chest: true, copies: 1 }] }) });
    api.openClimbChest.mockResolvedValue({ opened: { kind: "road", xp: 50, fromXp: 620, toXp: 670, levelUp: null, cards: [{ t: "card", id: "riku", copies: 1, fresh: true, gold: false }] }, state: after });
    wrap(<Missions />, "/missions?tab=season");
    fireEvent.click(await screen.findByRole("button", { name: "Open" }));
    fireEvent.click(screen.getByRole("button", { name: "Open the chest" }));
    await waitFor(() => expect(api.openClimbChest.mock.calls[0]?.[0]).toBe("road"));
    expect(await screen.findByText("Riku is new in your album.")).toBeInTheDocument();
  });

  it("album: owned, Gold and still-to-win cards", async () => {
    api.getClimb.mockResolvedValue(climb());
    wrap(<Missions />, "/missions?tab=album");
    expect(await screen.findByText("2 of 3 cards")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Kemi, Rare, Gold edition" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Riku, not collected yet" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Zara, Common" }));
    expect(within(screen.getByRole("dialog", { name: "Zara card" })).getByText("Beat Zara")).toBeInTheDocument();
  });

  it("badges: trophies stay hidden until earned, ranks show the next step", async () => {
    api.getClimb.mockResolvedValue(climb());
    wrap(<Missions />, "/missions?tab=badges");
    expect(await screen.findByRole("button", { name: "First win, earned" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hidden" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Science: Bronze" }));
    expect(screen.getByText("35 more right answers for Silver.")).toBeInTheDocument();
  });

  it("your look: wearing something owned saves it; a locked one says how to get it", async () => {
    api.getClimb.mockResolvedValue(climb());
    api.wearLook.mockResolvedValue({ ...collection().look, title: "Cast Collector" });
    wrap(<Missions />, "/missions?tab=look");
    fireEvent.click(await screen.findByRole("button", { name: "Night Owl: Level 5" }));
    expect(screen.getByRole("status")).toHaveTextContent("Night Owl opens at level 5.");
    expect(api.wearLook).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Cast Collector: tap to wear" }));
    await waitFor(() => expect(api.wearLook).toHaveBeenCalledWith("title", "Cast Collector"));
    expect(await screen.findByRole("button", { name: "Cast Collector: wearing" })).toBeInTheDocument();
  });
});

describe("the league tab", () => {
  it("shows the podium, your place and who moves", async () => {
    api.getClimb.mockResolvedValue(climb());
    const rows = Array.from({ length: 9 }, (_, i) => ({ userId: i + 1, xp: 300 - i * 20, nickname: `P${i + 1}`, avatarUrl: null, me: i === 4 }));
    api.getLeague.mockResolvedValue({ joined: true, week: "2026-12-21", tier: 1, name: "Silver", leagues: ["Bronze", "Silver", "Gold", "Diamond", "Legend"], ends: new Date(Date.now() + 2 * 86_400_000).toISOString(), moveUp: 3, moveDown: 3, rows, last: null });
    wrap(<Missions />, "/missions?tab=league");
    expect(await screen.findByText("Top 3 move up")).toBeInTheDocument();
    expect(screen.getByText("Bottom 3 move down")).toBeInTheDocument();
    expect(screen.getByText("P5 (you)")).toBeInTheDocument();
    expect(screen.getByText(/41 XP more puts you in the top 3/)).toBeInTheDocument();
    expect(screen.getByText("Move up to Gold")).toBeInTheDocument();
  });
});

describe("the lobby and the result screen", () => {
  it("the lobby gets a league plate only when the server has leagues", async () => {
    api.getClimb.mockResolvedValue(climb());
    const { container, unmount } = wrap(<Plates />);
    expect(await screen.findByRole("button", { name: "Silver league. See your place this week" })).toBeInTheDocument();
    expect(container.querySelector(".cx-plates.four")).not.toBeNull();
    unmount();
    api.getClimb.mockResolvedValue(climb({ collection: null }));
    const second = wrap(<Plates />);
    await screen.findByRole("button", { name: "1 of 3 missions done today" });
    expect(screen.queryByText("league")).toBeNull();
    expect(second.container.querySelector(".cx-plates.four")).toBeNull();
  });

  it("the result screen lists a won card and a new rank", async () => {
    api.getClimb.mockResolvedValue(climb({
      lastGain: { matchId: "m1", xp: 20, fromXp: 600, toXp: 620, won: true, tokens: [
        { t: "card", id: "zara", copies: 1, fresh: true, gold: false },
        { t: "mastery", category: "Science", tier: "Bronze" },
        { t: "unlock", level: 4, kind: "mode", name: "Category roulette", soon: true },
      ] },
    }));
    wrap(<ClimbGain matchId="m1" ready />);
    expect(await screen.findByText("Zara card")).toBeInTheDocument();
    expect(screen.getByText("New in your album")).toBeInTheDocument();
    expect(screen.getByText("Bronze in Science")).toBeInTheDocument();
    expect(screen.getByText("New way to play, coming soon")).toBeInTheDocument();
  });
});

describe("worn sounds", () => {
  it("the ringtone you wear reaches the sound engine; the Arena bell stays the default", () => {
    expect(soundEngine.ringStyle).toBe("Arena bell");
    useLookStore.getState().setSounds("Rising call", "Arcade");
    expect(soundEngine.ringStyle).toBe("Rising call");
    useLookStore.getState().setSounds("Arena bell", "Standard");
    expect(soundEngine.ringStyle).toBe("Arena bell");
  });
});
