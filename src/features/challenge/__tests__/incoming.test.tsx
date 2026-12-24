import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import IncomingChallenges from "../IncomingChallenges";
import { CHECK_EVERY_MS, fromBoard } from "../incoming";

const api = vi.hoisted(() => ({
  list: vi.fn(), accept: vi.fn(), decline: vi.fn(), join: vi.fn(), seen: vi.fn(),
  ring: vi.fn(), hush: vi.fn(),
  on: {} as Record<string, (p: unknown) => void>,
}));

vi.mock("@/lib/auth/currentUser", () => ({ getMyUserId: () => 7 }));
vi.mock("@/lib/api/clubs", () => ({ getMyClub: vi.fn().mockRejectedValue(new Error("off")), getClubsOf: vi.fn().mockResolvedValue({}) }));
vi.mock("@/store/authStore", () => ({ getToken: () => "t" }));
vi.mock("@/store/quizProfileStore", async (real) => ({ ...(await real<object>()), hasQuizProfile: () => true }));
vi.mock("@/lib/soundEngine", () => ({ soundEngine: { play: vi.fn(), tone: vi.fn(), startBellLoop: vi.fn(), stopBellLoop: vi.fn(), startRing: api.ring, stopRing: api.hush } }));
vi.mock("@/lib/socket/emitters", () => ({ joinMatch: api.join, sayChallengeSeen: api.seen }));
vi.mock("@/lib/socket/socket", () => ({ getSocket: () => ({ on: (e: string, f: (p: unknown) => void) => { api.on[e] = f; }, off: vi.fn() }) }));
vi.mock("@/lib/api/lobby", () => ({
  getChallenges: api.list, acceptChallenge: api.accept, declineChallenge: api.decline,
  counterOffer: vi.fn(), createChallenge: vi.fn(), forfeitMatch: vi.fn(), fetchCategories: vi.fn(), cancelChallenge: vi.fn(), getActiveMatch: vi.fn(),
}));

const soon = () => new Date(Date.now() + 50_000).toISOString();
const fromAda = (id = "c1") => ({ id, challengerId: 9, challengerNickname: "Ada_Quiz", challengerAvatar: "a.svg", opponentId: 7, wagerAmount: "50", categoryName: "Science", expiresAt: soon() });

const Where = () => <span data-testid="at">{useLocation().pathname}</span>;
const show = (path: string) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>
        <IncomingChallenges />
        <Where />
        <Routes><Route path="*" element={null} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
const popUp = () => screen.queryByText("Ada_Quiz challenged you");

beforeEach(() => {
  api.on = {};
  [api.list, api.accept, api.decline, api.join, api.seen, api.ring, api.hush].forEach((f) => f.mockReset());
  api.list.mockResolvedValue({ success: true, challenges: [] });
  sessionStorage.setItem("userProfile", JSON.stringify({ nickname: "Tobi_9", avatar: "t.svg" }));
});
afterEach(() => { vi.useRealTimers(); sessionStorage.clear(); });

describe("challenges sent to me", () => {
  it("ring once when they arrive, and stop on a tap or when they go", async () => {
    api.list.mockResolvedValue({ success: true, challenges: [fromAda()] });
    show("/wallet");
    await screen.findByText("Ada_Quiz challenged you");
    expect(api.ring).toHaveBeenCalledTimes(1);
    fireEvent.pointerDown(screen.getByText("Ada_Quiz challenged you"));
    expect(api.hush).toHaveBeenCalled();
    api.hush.mockClear();
    act(() => api.on.challenge_cancelled?.({ challengeId: "c1" }));
    await waitFor(() => expect(popUp()).toBeNull());
    expect(api.hush).toHaveBeenCalled();
    expect(api.ring).toHaveBeenCalledTimes(1);
  });

  it("show on screens outside the lobby, like the invite page", async () => {
    api.list.mockResolvedValue({ success: true, challenges: [fromAda()] });
    show("/invite/abc");
    expect(await screen.findByText("Ada_Quiz challenged you")).toBeTruthy();
    expect(api.list).toHaveBeenCalledWith(expect.objectContaining({ forMe: true }));
    // and the challenger is told it's on screen, once
    await waitFor(() => expect(api.seen).toHaveBeenCalledWith("c1"));
    expect(api.seen).toHaveBeenCalledTimes(1);
  });

  it("turn up by asking, when the live message was missed", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    show("/leaderboard");
    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(popUp()).toBeNull();
    api.list.mockResolvedValue({ success: true, challenges: [fromAda()] });
    await act(() => vi.advanceTimersByTimeAsync(CHECK_EVERY_MS));
    expect(popUp()).toBeTruthy();
  });

  it("also arrive live, and leave when the challenger withdraws", async () => {
    show("/campaign/quiz");
    await waitFor(() => expect(api.on.challenge_received).toBeTruthy());
    act(() => api.on.challenge_received({ challengeId: "c2", challenger: { userId: 9, nickname: "Ada_Quiz", avatarUrl: "", chutaBalance: 0 }, categoryName: "Art", wagerAmount: 0, expiresAt: soon() }));
    expect(popUp()).toBeTruthy();
    act(() => api.on.challenge_cancelled({ challengeId: "c2" }));
    expect(popUp()).toBeNull();
  });

  it("close when I answer it on another screen", async () => {
    api.list.mockResolvedValue({ success: true, challenges: [fromAda()] });
    show("/lobby");
    await waitFor(() => expect(popUp()).toBeTruthy());
    act(() => api.on.challenge_closed({ challengeId: "c1" }));
    expect(popUp()).toBeNull();
    api.list.mockResolvedValue({ success: true, challenges: [] });
  });

  it("the screen that's accepting it carries on into the game", async () => {
    let done: (v: unknown) => void = () => {};
    api.list.mockResolvedValue({ success: true, challenges: [fromAda()] });
    api.accept.mockReturnValue(new Promise((r) => { done = r; }));
    show("/lobby");
    fireEvent.click(await screen.findByRole("button", { name: /^accept/i }));
    await waitFor(() => expect(api.accept).toHaveBeenCalled());
    act(() => api.on.challenge_closed({ challengeId: "c1" }));
    expect(popUp()).toBeTruthy();
    await act(async () => done({ success: true, matchId: "c1", questions: [] }));
    await waitFor(() => expect(screen.getByTestId("at").textContent).toBe("/game"));
  });

  it("wait while I'm in a real match, then show", async () => {
    api.list.mockResolvedValue({ success: true, challenges: [fromAda()] });
    show("/game");
    await waitFor(() => expect(api.list).toHaveBeenCalled());
    expect(popUp()).toBeNull();
    expect(api.seen).not.toHaveBeenCalled();
  });

  it("ignore challenges meant for someone else, even from an older server", async () => {
    api.list.mockResolvedValue({ success: true, challenges: [{ ...fromAda(), opponentId: null }, { ...fromAda("c3"), opponentId: 12 }] });
    show("/lobby");
    await waitFor(() => expect(api.list).toHaveBeenCalled());
    await act(() => Promise.resolve());
    expect(popUp()).toBeNull();
  });

  it("don't come back after I close one", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    api.list.mockResolvedValue({ success: true, challenges: [fromAda()] });
    show("/wallet");
    await act(() => vi.advanceTimersByTimeAsync(100));
    fireEvent.click(screen.getByRole("button", { name: /close/i }));
    await act(() => vi.advanceTimersByTimeAsync(CHECK_EVERY_MS * 2));
    expect(popUp()).toBeNull();
  });

  it("accepting takes me into the game with the right opponent", async () => {
    api.list.mockResolvedValue({ success: true, challenges: [fromAda()] });
    api.accept.mockResolvedValue({ success: true, matchId: "c1", questions: [{ id: "q1", questionText: "?", options: { a: "1" } }] });
    show("/guide");
    fireEvent.click(await screen.findByRole("button", { name: /^accept/i }));
    await waitFor(() => expect(screen.getByTestId("at").textContent).toBe("/game"));
    const match = JSON.parse(sessionStorage.getItem("currentMatch") ?? "null");
    expect(match).toMatchObject({ matchId: "c1", challengerId: 9, player2: { userId: 9, name: "Ada_Quiz" }, player1: { name: "Tobi_9" } });
    expect(api.join).toHaveBeenCalledWith("c1");
  });
});

it("reads the server's list in the live message's shape", () => {
  expect(fromBoard(fromAda() as never)).toMatchObject({ challengeId: "c1", wagerAmount: 50, challenger: { userId: 9, nickname: "Ada_Quiz" } });
  expect(fromBoard({ ...fromAda(), challengerId: undefined } as never)).toBeNull();
});
