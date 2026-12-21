/**
 * The head-to-head game, played through the real page with a fake server:
 * against an AI (player first, then the AI, then both shown) and against a
 * person (both at once, 2 second reveal).
 */
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Gameplay from "@/pages/Gameplay";
import AiStartModal from "@/features/ai-opponents/AiStartModal";
import type { AiOpponent } from "@/features/ai-opponents/api";
import { commentary, explain, learn } from "../rounds";

type Handler = (data: unknown) => void;
const wire = vi.hoisted(() => ({
  on: {} as Record<string, ((d: unknown) => void) | undefined>,
  submit: vi.fn(),
  getMatch: vi.fn(),
  bell: { start: vi.fn(), stop: vi.fn() },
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
vi.mock("@/lib/soundEngine", () => ({ soundEngine: { muted: false, tone: vi.fn(), play: vi.fn(), startBellLoop: wire.bell.start, stopBellLoop: wire.bell.stop } }));

const ME = 7;
const AI = 900;
const REVEAL = 3500;
const questions = ["2 + 2?", "3 + 3?"].map((questionText, i) => ({ id: `q${i}`, questionText, options: { a: "one", b: "two", c: "three" } }));
const aiGame = { player2: { userId: AI, name: "Kemi", avatar: "", isBot: true }, ai: { key: "kemi", level: "rookie", categoryId: "c", categoryName: "Arts", turns: { revealMs: REVEAL } } };
const humanGame = { player2: { userId: 22, name: "Bola", avatar: "" } };

const wrap = (ui: JSX.Element) => render(
  <QueryClientProvider client={new QueryClient()}><MemoryRouter>{ui}</MemoryRouter></QueryClientProvider>
);
const tick = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const option = (text: string) => screen.getByText(text).closest("button")!;
const server = (event: string, data: object) => act(() => wire.on[event]!(data));
const score = (side: string) => document.querySelector(`.fo-side.${side} .fo-num`)?.textContent;
const has = (text: string | RegExp) => screen.queryAllByText(text).length > 0;

async function play(extra: object) {
  sessionStorage.setItem("currentMatch", JSON.stringify({ matchId: "m1", player1: { name: "Ada", avatar: "" }, questions, challengerId: ME, ...extra }));
  wrap(<Gameplay />);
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

describe("against an AI player", { timeout: 20000 }, () => {
  it("you go first, then the AI, then both answers and both times show together", async () => {
    await play(aiGame);
    expect(has("AI")).toBe(true);
    expect(has("Your turn")).toBe(true);
    expect(option("one")).toBeEnabled();

    await tick(2400);
    fireEvent.click(option("one"));
    expect(wire.submit).toHaveBeenCalledTimes(1);
    expect(wire.submit.mock.calls[0][0]).toMatchObject({ questionId: "q0", answer: "a", timeInSeconds: 2, answerSeconds: 2.4 });
    expect(has("Kemi is choosing")).toBe(true);
    expect(option("two")).toBeDisabled();

    // The server's reply doesn't show yet: the AI hasn't picked.
    server("answer_recorded", { questionId: "q0", correct: true, correctAnswer: "a", pointsEarned: 8, answerSeconds: 2.5 });
    server("opponent_progress", { userId: ME, questionId: "q0", answersCount: 1, score: 8 }); // our own, echoed back
    await tick(3000);
    expect(has("Kemi is choosing")).toBe(true);
    expect(option("one")).not.toHaveTextContent("the right answer");
    expect(score("you")).toBe("0");

    server("opponent_progress", { userId: AI, questionId: "q0", answersCount: 1, score: 0, pointsEarned: 0, correct: false, answerSeconds: 3.2, answer: "c" });
    expect(has("Kemi picks C")).toBe(true);
    await tick(700);
    expect(option("one")).toHaveTextContent("your pick, the right answer");
    expect(option("three")).toHaveTextContent("Kemi's pick");
    expect(has("You 2.5s")).toBe(true);
    expect(has("3.2s") || has(/3\.2s/)).toBe(true);
    await tick(700);
    expect(score("you")).toBe("8");

    await tick(REVEAL - 1500);
    expect(has("2 + 2?")).toBe(true); // time to read it
    await tick(200);
    expect(has("3 + 3?")).toBe(true);
    expect(has("Your turn")).toBe(true);
    expect(has("10")).toBe(true); // a full clock
  });

  it("counts down the AI's short turn clock while it chooses", async () => {
    await play(aiGame);
    fireEvent.click(option("one"));
    expect(screen.getByRole("timer", { name: "Kemi has 5 seconds left" })).toBeInTheDocument();
    await tick(2000);
    expect(screen.getByRole("timer", { name: "Kemi has 3 seconds left" })).toBeInTheDocument();
  });

  it("a lost AI pick is fetched from the server, so the game never moves on without it", async () => {
    await play(aiGame);
    // What the server says once asked: the AI did answer, its message just never arrived.
    wire.getMatch.mockClear().mockResolvedValue({ success: true, match: { status: "active", participants: [{ userId: ME, score: 8, answers: [1] }, { userId: AI, score: 6, answers: [1] }] } });
    fireEvent.click(option("one"));
    server("answer_recorded", { questionId: "q0", correct: true, correctAnswer: "a", pointsEarned: 8 });
    await tick(5000);
    expect(has("2 + 2?")).toBe(true); // still waiting for the pick: no skipping ahead
    await tick(2100);
    expect(wire.getMatch).toHaveBeenCalled();
    await tick(REVEAL + 100);
    expect(has("3 + 3?")).toBe(true);
  });

  it("never leaves the player stuck if even the server can't say", async () => {
    wire.getMatch.mockRejectedValue(new Error("offline"));
    await play(aiGame);
    fireEvent.click(option("one"));
    server("answer_recorded", { questionId: "q0", correct: true, correctAnswer: "a", pointsEarned: 8 });
    await tick(20000);
    expect(has("2 + 2?")).toBe(true);
    for (let i = 0; i < 10; i++) await tick(3000);
    await tick(REVEAL + 100);
    expect(has("3 + 3?")).toBe(true);
  });

  it("running out of time sends one timeout and passes the turn", async () => {
    await play(aiGame);
    await tick(10100);
    expect(wire.submit).toHaveBeenCalledTimes(1);
    expect(wire.submit.mock.calls[0][0]).toMatchObject({ answer: "timeout", answerSeconds: 10 });
    expect(has("Time's up. Kemi to answer")).toBe(true);
  });

  it("a refresh during the AI's turn waits for it, then carries on", async () => {
    wire.getMatch.mockResolvedValue({ success: true, match: { participants: [{ userId: ME, score: 8, answers: [1] }, { userId: AI, score: 0, answers: [] }] } });
    await play(aiGame);
    expect(has("3 + 3?")).toBe(true);
    expect(has("Kemi is finishing the last question")).toBe(true);
    expect(option("one")).toBeDisabled();
    server("opponent_progress", { userId: AI, questionId: "q0", answersCount: 1, score: 0, correct: false });
    expect(has("Your turn")).toBe(true);
    expect(option("one")).toBeEnabled();
  });

  it("a level score: the last answer shows, then both total times say why", async () => {
    await play({ ...aiGame, questions: questions.slice(0, 1) });
    fireEvent.click(option("one"));
    server("answer_recorded", { questionId: "q0", correct: true, correctAnswer: "a", pointsEarned: 8, answerSeconds: 2.1 });
    server("opponent_progress", { userId: AI, questionId: "q0", answersCount: 1, score: 8, pointsEarned: 8, correct: true, answerSeconds: 3.4, answer: "a" });
    server("match_ended", { player1Score: 8, player2Score: 8, player1UserId: ME, player2UserId: AI, winnerId: ME, reason: "completed", scores: { [ME]: { answerSeconds: 2.1 }, [AI]: { answerSeconds: 3.4 } } });
    await tick(700);
    expect(has("You both got it")).toBe(true);
    await tick(REVEAL);
    expect(has("You win")).toBe(true);
    expect(has("Same score, so the faster player wins. You were 1.3s quicker.")).toBe(true);
    expect(has("2.1s") && has("3.4s")).toBe(true);
    expect(has("Rematch Kemi")).toBe(true);
    expect(has(/Message/)).toBe(false);
  });
});

describe("against a person", { timeout: 20000 }, () => {
  it("both play at once, and the answer shows for 2 seconds", async () => {
    await play(humanGame);
    expect(has("AI")).toBe(false);
    expect(option("one")).toBeEnabled();
    server("opponent_progress", { userId: 22, questionId: "q0", answersCount: 1, score: 8, correct: true, answerSeconds: 1.5 });
    expect(has("Bola has answered. Your turn")).toBe(true);

    fireEvent.click(option("two"));
    server("answer_recorded", { questionId: "q0", correct: false, correctAnswer: "a", pointsEarned: 0, answerSeconds: 4, opponentAnswer: { answer: "a", correct: true, answerSeconds: 1.5 } });
    expect(has("Bola got that one")).toBe(true);
    expect(option("one")).toHaveTextContent("Bola's pick, the right answer");
    await tick(2050);
    expect(has("3 + 3?")).toBe(true);
  });

  it("an opponent who hasn't answered yet gives nothing away", async () => {
    await play(humanGame);
    fireEvent.click(option("one"));
    server("answer_recorded", { questionId: "q0", correct: true, correctAnswer: "a", pointsEarned: 8, answerSeconds: 1 });
    expect(has("You got it")).toBe(true);
    expect(has("Bola is still choosing")).toBe(true);
  });

  it("finishing first waits for the other player instead of guessing a winner", async () => {
    await play({ ...humanGame, questions: questions.slice(0, 1) });
    fireEvent.click(option("one"));
    server("answer_recorded", { questionId: "q0", correct: true, correctAnswer: "a", pointsEarned: 8 });
    wire.getMatch.mockResolvedValue({ success: true, match: { winnerId: null, participants: [{ userId: ME, score: 8, answers: [1] }, { userId: 22, score: 0, answers: [] }] } });
    await tick(30000);
    expect(has("Waiting for Bola")).toBe(true);
    expect(has("Bola is on question 1 of 1")).toBe(true);
    server("match_ended", { player1Score: 8, player2Score: 0, player1UserId: ME, player2UserId: 22, winnerId: ME, reason: "completed" });
    expect(has("You win")).toBe(true);
    expect(has("Message Bola")).toBe(true);
  });

  it("a forfeit ends it at once and keeps saying who left", async () => {
    await play(humanGame);
    wire.getMatch.mockResolvedValue({ success: true, match: { winnerId: ME, participants: [{ userId: ME, score: 0, answers: [] }, { userId: 22, score: 0, answers: [] }] } });
    server("match_ended", { player1Score: 0, player2Score: 0, player1UserId: ME, player2UserId: 22, winnerId: ME, reason: "forfeit" });
    await tick(3500);
    expect(has("Bola left the game, so you win this one.")).toBe(true);
  });

  it("a refresh on the results shows the results again", async () => {
    sessionStorage.setItem("matchEnded", "true");
    await play({ ...humanGame, finalScores: { p1: 30, p2: 41, winnerId: 22, seconds: [20, 30] } });
    expect(has("Bola wins")).toBe(true);
    expect(has("30.0s")).toBe(true);
  });
});

it("a match with nobody to play goes back to the lobby instead of starting", async () => {
  await play({ player2: undefined });
  expect(has("Back to lobby")).toBe(true);
  expect(has("2 + 2?")).toBe(false);
});

describe("the challenge bell", () => {
  it("rings while the AI challenge is open, like a person's, and stops when it closes", () => {
    const opponent = { key: "kemi", userId: AI, nickname: "Kemi", avatarUrl: "", level: "rookie", levelLabel: "Rookie", tagline: "", strong: [], weak: [], isBot: true } as AiOpponent;
    const { unmount } = wrap(<AiStartModal opponent={opponent} onClose={() => {}} />);
    expect(wire.bell.start).toHaveBeenCalledTimes(1);
    unmount();
    expect(wire.bell.stop).toHaveBeenCalled();
  });
});

describe("the words", () => {
  const side = (correct: boolean) => ({ correct, points: correct ? 8 : 0, answer: "a" });
  const say = (...results: [boolean, boolean][]) =>
    commentary({ name: "Kemi", inTurns: true, locked: false, answered: true, revealed: true, rounds: results.map(([a, b]) => ({ mine: side(a), theirs: side(b), correctAnswer: "b" })) });

  it("tells the story of the game", () => {
    expect(say([true, true])).toBe("You both got it");
    expect(say([true, false], [false, true], [false, true])).toBe("Kemi takes the lead");
    expect(say([false, false])).toBe("Nobody got it. The answer is B");
    expect(say([true, false], [true, true], [true, true])).toBe("3 in a row");
  });

  it("only credits speed when speed decided it", () => {
    const base = { name: "Kemi", won: false, questions: 10, right: [5, 5] as [number, number] };
    expect(explain({ ...base, scores: [40, 40], seconds: [30, 28] })).toBe("Same score, so the faster player wins. Kemi was 2.0s quicker.");
    expect(explain({ ...base, scores: [40, 48], seconds: [30, 28] })).toBe("You got 5 of 10 right. Kemi got 5.");
  });

  it("keeps what is already known when more arrives", () => {
    const log = learn(learn({}, "q", "mine", { answer: "a", seconds: 2 }), "q", "mine", { correct: true, answer: undefined }, "a");
    expect(log.q).toEqual({ mine: { answer: "a", seconds: 2, correct: true }, correctAnswer: "a" });
  });
});

describe("a tournament's knockout match", () => {
  const cup = { ...humanGame, tournamentId: "t1", roundNumber: 1 };
  const end = (winnerId: number, mine: number, theirs: number) =>
    server("match_ended", { winnerId, player1UserId: ME, player1Score: mine, player2Score: theirs, scores: { [ME]: { answerSeconds: 9 }, 22: { answerSeconds: 5 } } });

  it("the winner goes through, and a tie doesn't show times that say otherwise", async () => {
    await play(cup);
    end(ME, 16, 16);
    expect(has("Same score. The faster finish goes through.")).toBe(true);
    expect(has(/You go through/)).toBe(true);
    expect(has("Total answering time")).toBe(false);
    expect(screen.getByRole("button", { name: "Back to tournament" })).toBeInTheDocument();
  });

  it("the loser is out", async () => {
    await play(cup);
    end(22, 8, 16);
    expect(has("You're out of the tournament.")).toBe(true);
  });
});
