import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import IncomingChallenges from "../IncomingChallenges";
import { handledByLobby, useLobbyHandles } from "../lobbyHandles";

const api = vi.hoisted(() => ({
  list: vi.fn(), counter: vi.fn(), cancel: vi.fn(), join: vi.fn(), seen: vi.fn(), active: vi.fn(),
  on: {} as Record<string, (p: unknown) => void>,
}));

vi.mock("@/lib/auth/currentUser", () => ({ getMyUserId: () => 7 }));
vi.mock("@/lib/api/clubs", () => ({ getMyClub: vi.fn().mockRejectedValue(new Error("off")), getClubsOf: vi.fn().mockResolvedValue({}) }));
vi.mock("@/store/authStore", () => ({ getToken: () => "t" }));
vi.mock("@/store/quizProfileStore", async (real) => ({ ...(await real<object>()), hasQuizProfile: () => true }));
vi.mock("@/lib/soundEngine", () => ({ soundEngine: { play: vi.fn(), tone: vi.fn(), startBellLoop: vi.fn(), stopBellLoop: vi.fn(), startRing: vi.fn(), stopRing: vi.fn() } }));
vi.mock("@/lib/socket/emitters", () => ({ joinMatch: api.join, sayChallengeSeen: api.seen }));
vi.mock("@/lib/socket/socket", () => ({ getSocket: () => ({ on: (e: string, f: (p: unknown) => void) => { api.on[e] = f; }, off: vi.fn() }) }));
vi.mock("@/lib/api/lobby", () => ({
  getChallenges: api.list, acceptChallenge: vi.fn(), declineChallenge: vi.fn(),
  counterOffer: api.counter, createChallenge: vi.fn(), forfeitMatch: vi.fn(), fetchCategories: vi.fn(),
  cancelChallenge: api.cancel, getActiveMatch: api.active,
}));

const soon = () => new Date(Date.now() + 50_000).toISOString();
const fromAda = { challengeId: "c1", challenger: { userId: 9, nickname: "Ada_Quiz", avatarUrl: "a.svg", chutaBalance: 0 }, categoryName: "Science", wagerAmount: 50, expiresAt: soon() };

const Where = () => <span data-testid="at">{useLocation().pathname}</span>;
const show = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={["/lobby"]}>
        <IncomingChallenges />
        <Where />
        <Routes><Route path="*" element={null} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );

/** Bola (me) gets Ada's challenge and offers 200 MP instead. */
async function counterWith200() {
  show();
  await waitFor(() => expect(api.on.challenge_received).toBeTruthy());
  act(() => api.on.challenge_received({ ...fromAda, expiresAt: soon() }));
  fireEvent.click(screen.getByRole("button", { name: "Change points" }));
  fireEvent.click(screen.getByRole("button", { name: "200 MP" }));
  fireEvent.click(screen.getByRole("button", { name: "Offer 200 MP" }));
  await screen.findByText("Waiting for Ada_Quiz");
}

beforeEach(() => {
  api.on = {};
  [api.list, api.counter, api.cancel, api.join, api.seen, api.active].forEach((f) => f.mockReset());
  api.list.mockResolvedValue({ success: true, challenges: [] });
  api.active.mockResolvedValue({ success: true, match: null });
  api.counter.mockResolvedValue({ success: true, counterOfferId: "k1", newWagerAmount: 200 });
  api.cancel.mockResolvedValue({ success: true });
  useLobbyHandles.getState().clear();
  sessionStorage.setItem("userProfile", JSON.stringify({ nickname: "Bola_B", avatar: "b.svg" }));
});
afterEach(() => sessionStorage.clear());

describe("after I send a counter-offer", () => {
  it("I wait for their answer, with my new points shown", async () => {
    await counterWith200();
    expect(api.counter).toHaveBeenCalledWith("c1", { newWagerAmount: 200 });
    expect(screen.getByText(/200/)).toBeTruthy();
    act(() => api.on.challenge_seen({ challengeId: "k1" }));
    expect(screen.getByText("Ada_Quiz has seen your challenge.")).toBeTruthy();
  });

  it("when they accept, I go into the game with them", async () => {
    await counterWith200();
    act(() => api.on.challenge_accepted({
      challengeId: "k1", matchId: "k1", startTime: "", questions: [{ id: "q1", questionText: "?", options: { a: "1" } }],
      opponent: { userId: 9, nickname: "Ada_Quiz", avatarUrl: "a.svg" },
    }));
    expect(screen.getByText("Ada_Quiz accepted!")).toBeTruthy();
    await waitFor(() => expect(screen.getByTestId("at").textContent).toBe("/game"), { timeout: 2000 });
    expect(JSON.parse(sessionStorage.getItem("currentMatch") ?? "null")).toMatchObject({
      matchId: "k1", challengerId: 7, player1: { name: "Bola_B" }, player2: { userId: 9, name: "Ada_Quiz" },
    });
    expect(api.join).toHaveBeenCalledWith("k1");
  });

  it("someone else's accepted game doesn't pull me in", async () => {
    await counterWith200();
    act(() => api.on.challenge_accepted({ challengeId: "other", matchId: "other", startTime: "", questions: [], opponent: { userId: 3, nickname: "X", avatarUrl: "" } }));
    expect(screen.getByText("Waiting for Ada_Quiz")).toBeTruthy();
    expect(api.join).not.toHaveBeenCalled();
  });

  it("when they say no, I'm told, and only Back to lobby is offered", async () => {
    await counterWith200();
    act(() => api.on.challenge_declined({ challengeId: "k1", refundAmount: 200 }));
    expect(screen.getByText("Ada_Quiz declined your challenge.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Change the terms" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Back to lobby" }));
    expect(screen.queryByText("Not this time")).toBeNull();
  });

  it("when time runs out I'm told, and leaving withdraws it so my points come back", async () => {
    await counterWith200();
    act(() => api.on.challenge_timeout({ challengeId: "k1" }));
    expect(screen.getByText("Time's up")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Resend" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Back to lobby" }));
    await waitFor(() => expect(api.cancel).toHaveBeenCalledWith("k1"));
    expect(screen.queryByText("Time's up")).toBeNull();
  });

  it("I can withdraw it while waiting", async () => {
    await counterWith200();
    fireEvent.click(screen.getByRole("button", { name: "Cancel challenge" }));
    await waitFor(() => expect(api.cancel).toHaveBeenCalledWith("k1"));
    expect(screen.queryByText("Waiting for Ada_Quiz")).toBeNull();
  });

  it("if the counter fails, the pop-up stays with the reason", async () => {
    api.counter.mockRejectedValue(new Error("Insufficient balance for counter-offer."));
    show();
    await waitFor(() => expect(api.on.challenge_received).toBeTruthy());
    act(() => api.on.challenge_received({ ...fromAda, expiresAt: soon() }));
    fireEvent.click(screen.getByRole("button", { name: "Change points" }));
    fireEvent.click(screen.getByRole("button", { name: "200 MP" }));
    fireEvent.click(screen.getByRole("button", { name: "Offer 200 MP" }));
    expect(await screen.findByText("Insufficient balance for counter-offer.")).toBeTruthy();
    expect(screen.queryByText("Waiting for Ada_Quiz")).toBeNull();
  });
});

describe("a counter-offer to a challenge I sent", () => {
  it("doesn't open the incoming pop-up while the lobby's window shows it", async () => {
    useLobbyHandles.getState().add("mine");
    show();
    await waitFor(() => expect(api.on.challenge_received).toBeTruthy());
    act(() => api.on.challenge_received({ ...fromAda, challengeId: "k2", counterOf: "mine", expiresAt: soon() }));
    expect(screen.queryByText("Ada_Quiz challenged you")).toBeNull();
    expect(api.seen).not.toHaveBeenCalled();
  });

  it("matches by either id", () => {
    expect(handledByLobby(["a"], { challengeId: "a" })).toBe(true);
    expect(handledByLobby(["a"], { challengeId: "b", counterOf: "a" })).toBe(true);
    expect(handledByLobby(["a"], { challengeId: "b" })).toBe(false);
    expect(handledByLobby([], { challengeId: "b", counterOf: "a" })).toBe(false);
  });
});
