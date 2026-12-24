/**
 * When the server can't save an answer, the player is told and picks again,
 * instead of waiting on an answer the server never got ("Kemi is choosing" forever).
 */
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Gameplay from "@/pages/Gameplay";
import { forget, learn } from "../rounds";

type Handler = (data: unknown) => void;
const wire = vi.hoisted(() => ({
  on: {} as Record<string, ((d: unknown) => void) | undefined>,
  submit: vi.fn(),
  getMatch: vi.fn(),
}));

vi.mock("@/lib/socket/socket", () => ({
  getSocket: () => ({ on: (e: string, h: Handler) => { wire.on[e] = h; }, off: vi.fn() }),
  onConnectionChange: () => () => {},
}));
vi.mock("@/lib/socket/emitters", () => ({ joinMatch: vi.fn(), submitAnswer: wire.submit }));
vi.mock("@/hooks/useChallenge", () => ({
  useForfeitMatch: () => ({ mutate: vi.fn() }),
  useCategories: () => ({ data: { categories: [] }, isLoading: false }),
}));
vi.mock("@/hooks/useChat", () => ({ useGetOrCreateConversation: () => ({ mutate: vi.fn() }) }));
vi.mock("@/features/ai-opponents/hooks", () => ({
  useAiOpponents: () => ({ data: undefined }),
  useAiSummary: () => ({ data: undefined }),
  useStartAiMatch: () => ({ mutateAsync: vi.fn() }),
}));
vi.mock("@/lib/api/lobby", () => ({ getMatch: wire.getMatch }));
vi.mock("@/lib/soundEngine", () => ({ soundEngine: { muted: false, tone: vi.fn(), play: vi.fn(), startBellLoop: vi.fn(), stopBellLoop: vi.fn() } }));

const ME = 7;
const questions = ["2 + 2?", "3 + 3?"].map((questionText, i) => ({ id: `q${i}`, questionText, options: { a: "one", b: "two", c: "three", d: "four", e: "five" } }));
const aiGame = { player2: { userId: 900, name: "Kemi", avatar: "", isBot: true }, ai: { key: "kemi", level: "rookie", categoryId: "c", categoryName: "Arts", turns: { revealMs: 3500 } } };
const humanGame = { player2: { userId: 22, name: "Bola", avatar: "" } };

const tick = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const option = (text: string) => screen.getByText(text).closest("button")!;
const server = (event: string, data: object) => act(() => wire.on[event]!(data));
const has = (text: string | RegExp) => screen.queryAllByText(text).length > 0;
const clockShows = () => document.querySelector(".fo-clock b")?.textContent;
const refused = (message = "Validation error: Validation isIn on selectedAnswer failed", questionId: string | undefined = "q0") =>
  server("error", { code: "SUBMIT_ANSWER_ERROR", message, ...(questionId ? { questionId } : {}) });
const AGAIN = "Your answer didn't go through. Pick again.";

async function play(extra: object) {
  sessionStorage.setItem("currentMatch", JSON.stringify({ matchId: "m1", player1: { name: "Ada", avatar: "" }, questions, challengerId: ME, ...extra }));
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><Gameplay /></MemoryRouter></QueryClientProvider>);
  await tick(4050);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  wire.getMatch.mockImplementation(() => new Promise(() => {}));
  sessionStorage.clear();
  sessionStorage.setItem("auth_token", `x.${btoa(JSON.stringify({ id: ME }))}.x`);
});
afterEach(() => vi.useRealTimers());

describe("an answer the server couldn't save", { timeout: 20000 }, () => {
  it("against an AI: says so, opens the question again with the clock where it was, and plays on", async () => {
    await play(aiGame);
    await tick(2400);
    fireEvent.click(option("five"));
    expect(has("Kemi is choosing")).toBe(true);

    refused();
    expect(has(AGAIN)).toBe(true);
    expect(screen.getByRole("alert")).toHaveTextContent(AGAIN);
    expect(has("Kemi is choosing")).toBe(false);
    expect(has("Your turn")).toBe(true);
    expect(option("five")).toBeEnabled();
    expect(clockShows()).toBe("8"); // 7.6 seconds were left
    await tick(1000);
    expect(clockShows()).toBe("7");

    fireEvent.click(option("two"));
    expect(wire.submit).toHaveBeenCalledTimes(2);
    expect(wire.submit.mock.calls[1][0]).toMatchObject({ questionId: "q0", answer: "b" });
    expect(has(AGAIN)).toBe(false);
    server("answer_recorded", { questionId: "q0", correct: true, correctAnswer: "b", pointsEarned: 8 });
    server("opponent_progress", { userId: 900, questionId: "q0", answersCount: 1, score: 0, correct: false, answer: "a" });
    expect(has("Kemi picks A")).toBe(true);
  });

  it("against a person: the game waits for the new pick instead of moving on", async () => {
    await play(humanGame);
    fireEvent.click(option("one"));
    refused("connection terminated", undefined); // older servers don't say which question
    expect(has(AGAIN)).toBe(true);
    await tick(2500);
    expect(screen.getByText("2 + 2?")).toBeInTheDocument();
    expect(option("one")).toBeEnabled();
  });

  it("after the time ran out, gives a few seconds to pick", async () => {
    await play(aiGame);
    await tick(10000);
    expect(wire.submit.mock.calls[0][0]).toMatchObject({ answer: "timeout" });
    refused();
    expect(clockShows()).toBe("3");
    await tick(3000);
    expect(wire.submit).toHaveBeenCalledTimes(2); // the clock ran out again: sent as a timeout
  });

  it("after three failures, stops the clock so it can't loop, and says to check the connection", async () => {
    await play(aiGame);
    for (let i = 0; i < 3; i++) {
      fireEvent.click(option("one"));
      refused();
    }
    expect(has(/aren't going through/)).toBe(true);
    await tick(15000);
    expect(wire.submit).toHaveBeenCalledTimes(3); // no timeouts sent by themselves
    fireEvent.click(option("two"));
    expect(wire.submit).toHaveBeenCalledTimes(4);
  });

  it("leaves things alone when the server already has it, or for other errors", async () => {
    await play(aiGame);
    fireEvent.click(option("one"));
    server("error", { code: "JOIN_MATCH_ERROR", message: "boom" });
    refused("Question already answered");
    refused("nope", "q1"); // about another question
    expect(screen.queryByRole("alert")).toBeNull();
    expect(has("Kemi is choosing")).toBe(true);
  });
});

describe("forget", () => {
  it("drops my pick and keeps theirs", () => {
    const log = learn(learn({}, "q0", "mine", { answer: "e" }), "q0", "theirs", { answer: "a" });
    expect(forget(log, "q0")).toEqual({ q0: { theirs: { answer: "a" } } });
    expect(forget(log, "q9")).toBe(log);
  });
});
