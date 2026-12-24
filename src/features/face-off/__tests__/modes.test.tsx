/**
 * Stage 4b in the game itself: the Speed round's 5 second clock, Sudden death
 * ending early (the deciding answer shows first, and nobody "left"), Category
 * roulette's category on each question, and quick reactions both ways.
 * Same fake server as faceOff.test.tsx.
 */
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Gameplay from "@/pages/Gameplay";

type Handler = (data: unknown) => void;
const wire = vi.hoisted(() => ({
  on: {} as Record<string, ((d: unknown) => void) | undefined>,
  submit: vi.fn(),
  react: vi.fn(),
  getMatch: vi.fn(),
  words: ["GG", "Wow"] as string[] | null,
}));

vi.mock("@/lib/socket/socket", () => ({
  getSocket: () => ({ on: (e: string, h: Handler) => { wire.on[e] = h; }, off: vi.fn() }),
  onConnectionChange: () => () => {},
}));
vi.mock("@/lib/socket/emitters", () => ({ joinMatch: vi.fn(), submitAnswer: wire.submit, sendReaction: wire.react }));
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
vi.mock("@/features/climb/useClimb", () => ({
  useClimb: () => ({ data: wire.words ? { play: { words: wire.words, ladder: { order: [] } } } : {} }),
  useLooksOf: () => () => null,
}));
vi.mock("@/features/climb/ClimbGain", () => ({ default: () => null }));
vi.mock("@/lib/api/lobby", () => ({ getMatch: wire.getMatch }));
vi.mock("@/lib/soundEngine", () => ({ soundEngine: { muted: false, tone: vi.fn(), play: vi.fn(), startBellLoop: vi.fn(), stopBellLoop: vi.fn() } }));

const ME = 7;
const AI = 900;
const REVEAL = 3500;
const questions = ["2 + 2?", "3 + 3?", "4 + 4?"].map((questionText, i) => ({ id: `q${i}`, questionText, options: { a: "one", b: "two", c: "three" } }));
const aiGame = (mode?: object) => ({
  player2: { userId: AI, name: "Kemi", avatar: "", isBot: true },
  ai: { key: "kemi", level: "rookie", categoryId: "c", categoryName: "Arts", turns: { revealMs: REVEAL }, ...(mode ? { mode } : {}) },
});
const SPEED = { id: "speed", name: "Speed round", clock: 5, rules: [] };
const SUDDEN = { id: "sudden", name: "Sudden death", clock: 10, rules: [] };

const tick = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const option = (text: string) => screen.getByText(text).closest("button")!;
const server = (event: string, data: object) => act(() => wire.on[event]!(data));
const has = (text: string | RegExp) => screen.queryAllByText(text).length > 0;
const bubble = (side: string) => document.querySelector(`.fo-side.${side} .cx-say`)?.textContent ?? null;

async function play(extra: object, qs: object[] = questions) {
  sessionStorage.setItem("currentMatch", JSON.stringify({ matchId: "m1", player1: { name: "Ada", avatar: "" }, questions: qs, challengerId: ME, ...extra }));
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><Gameplay /></MemoryRouter></QueryClientProvider>);
  await tick(4050);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  wire.words = ["GG", "Wow"];
  wire.getMatch.mockImplementation(() => new Promise(() => {}));
  sessionStorage.clear();
  sessionStorage.setItem("auth_token", `x.${btoa(JSON.stringify({ id: ME }))}.x`);
});
afterEach(() => vi.useRealTimers());

describe("ways to play", { timeout: 20000 }, () => {
  it("a normal AI game is as it was: 10 seconds, no mode tag", async () => {
    await play(aiGame());
    expect(has("Question 1 of 3")).toBe(true);
    expect(document.querySelector(".cx-mode-tag")).toBeNull();
    await tick(9000);
    expect(wire.submit).not.toHaveBeenCalled();
    await tick(1100);
    expect(wire.submit.mock.calls[0][0]).toMatchObject({ answer: "timeout", timeInSeconds: 10 });
  });

  it("Speed round: 5 seconds a question, and says so", async () => {
    await play(aiGame(SPEED));
    expect(has("Speed round")).toBe(true);
    expect(screen.getByRole("timer")).toHaveAccessibleName("5 seconds left");
    await tick(5100);
    expect(wire.submit).toHaveBeenCalledTimes(1);
    expect(wire.submit.mock.calls[0][0]).toMatchObject({ answer: "timeout", timeInSeconds: 5 });
  });

  it("Sudden death: no 'of', and the deciding answer shows before the result, which nobody left", async () => {
    await play(aiGame(SUDDEN));
    expect(has("Question 1")).toBe(true);
    expect(has(/of 3/)).toBe(false);

    fireEvent.click(option("one"));
    server("answer_recorded", { questionId: "q0", correct: true, correctAnswer: "a", pointsEarned: 8, answerSeconds: 1 });
    server("opponent_progress", { userId: AI, questionId: "q0", answersCount: 1, score: 0, correct: false, answer: "b", answerSeconds: 2 });
    server("match_ended", { winnerId: ME, player1UserId: ME, player1Score: 8, player2Score: 0 });
    // Still on the question: its answer is seen first.
    expect(option("one")).toBeInTheDocument();
    await tick(REVEAL + 800);
    expect(has("You win")).toBe(true);
    expect(has(/left/i)).toBe(false);
    // Said by the rule that decided it, and only the questions played are listed.
    expect(has("Kemi missed question 1. You stayed in.")).toBe(true);
    expect(has(/Total answering time/)).toBe(false);
    expect(document.querySelectorAll(".fo-list li.fo-row")).toHaveLength(1);
  });

  it("Category roulette shows each question's own category", async () => {
    await play(aiGame({ id: "roulette", name: "Category roulette", clock: 10, rules: [] }), questions.map((q, i) => ({ ...q, category: ["Science", "Music", "Sport"][i] })));
    expect(has("Science")).toBe(true);
    expect(has("Category roulette")).toBe(true);
  });
});

describe("quick reactions", { timeout: 20000 }, () => {
  it("your word goes to the server and shows on your side; theirs shows on theirs", async () => {
    await play(aiGame());
    const group = screen.getByRole("group", { name: "Quick reactions" });
    expect(group).toHaveTextContent("GG");
    fireEvent.click(screen.getByRole("button", { name: "GG" }));
    expect(wire.react).toHaveBeenCalledWith("m1", "GG");
    expect(bubble("you")).toBe("GG");
    // One at a time.
    expect(screen.getByRole("button", { name: "Wow" })).toBeDisabled();

    server("quiz_reaction", { matchId: "m1", from: AI, word: "Wow" });
    expect(bubble("opp")).toBe("Wow");
    await tick(2000);
    expect(bubble("you")).toBeNull();
    expect(bubble("opp")).toBeNull();
    expect(screen.getByRole("button", { name: "Wow" })).toBeEnabled();
  });

  it("ignores words for another game", async () => {
    await play(aiGame());
    server("quiz_reaction", { matchId: "other", from: AI, word: "GG" });
    expect(bubble("opp")).toBeNull();
  });

  it("aren't there when the server doesn't have them, or in a tournament", async () => {
    wire.words = null;
    await play(aiGame());
    expect(screen.queryByRole("group", { name: "Quick reactions" })).toBeNull();
  });

  it("aren't there in a tournament", async () => {
    await play({ player2: { userId: 22, name: "Bola", avatar: "" }, tournamentId: "t1", roundNumber: 1 });
    expect(screen.queryByRole("group", { name: "Quick reactions" })).toBeNull();
  });
});
