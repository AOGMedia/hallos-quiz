/**
 * Person-vs-person games must look and behave exactly as before AI players
 * were added. These render the shared pieces with their defaults, and the
 * whole game screen for a normal match, and check the original wording.
 */
import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ChallengeIntro from "@/components/gameplay/ChallengeIntro";
import GameplayHeader from "@/components/gameplay/GameplayHeader";
import ResultsScoreCard from "@/components/results/ResultsScoreCard";

vi.mock("@/lib/socket/socket", () => ({
  getSocket: () => ({ on: vi.fn(), off: vi.fn() }),
  onConnectionChange: () => () => {},
}));
vi.mock("@/lib/socket/emitters", () => ({ joinMatch: vi.fn(), submitAnswer: vi.fn() }));
vi.mock("@/lib/socket/events", () => ({ attachMatchEvents: vi.fn(), detachMatchEvents: vi.fn() }));
vi.mock("@/hooks/useChallenge", () => ({ useForfeitMatch: () => ({ mutate: vi.fn() }) }));
vi.mock("@/hooks/useChat", () => ({ useGetOrCreateConversation: () => ({ mutate: vi.fn() }) }));
vi.mock("@/lib/api/lobby", () => ({ getMatch: vi.fn(() => new Promise(() => {})) }));

const p = (name: string) => ({ name, avatar: "", score: 3 });

describe("shared pieces keep their original wording by default", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("the intro", () => {
    render(<ChallengeIntro player1={p("Ada")} player2={p("Bola")} onComplete={() => {}} />);
    expect(screen.getByText("The Challenge is on...")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(2100));
    expect(screen.getByText("Friendly Challenge")).toBeInTheDocument();
    expect(screen.getByText("Morgan Points won")).toBeInTheDocument();
  });

  it("the game header", () => {
    render(<GameplayHeader player1={p("Ada")} player2={p("Bola")} questionNumber={1} totalQuestions={10} />);
    expect(screen.getByText("Live Challenge")).toBeInTheDocument();
    expect(screen.getByText("Opponent")).toBeInTheDocument();
  });

  it("the score card, with its View results toggle", () => {
    render(<ResultsScoreCard player1={p("Ada")} player2={p("Bola")} playTime="01min" showResults={false} onToggleResults={() => {}} />);
    expect(screen.getByText("Morgan Points won")).toBeInTheDocument();
    expect(screen.getByText("View results")).toBeInTheDocument();
  });
});

// The whole game page renders here, which takes a few seconds on a busy machine.
describe("the game screen", { timeout: 20000 }, () => {
  const question = { id: "q1", questionText: "2 + 2?", options: { a: "3", b: "4" } };

  const renderGame = async () => {
    const { default: Gameplay } = await import("@/pages/Gameplay");
    return render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <Gameplay />
        </MemoryRouter>
      </QueryClientProvider>
    );
  };

  beforeEach(() => {
    vi.useFakeTimers();
    sessionStorage.clear();
  });
  afterEach(() => vi.useRealTimers());

  const has = (text: string) => screen.queryAllByText(text).length > 0;

  it("a person-vs-person game reads exactly as before", async () => {
    sessionStorage.setItem("currentMatch", JSON.stringify({
      matchId: "m1",
      player1: { name: "Ada", avatar: "" },
      player2: { userId: 22, name: "Bola", avatar: "" },
      questions: [question],
      challengerId: 7,
    }));
    await renderGame();
    await act(async () => vi.advanceTimersByTime(2100));
    expect(has("Friendly Challenge")).toBe(true);
    expect(has("Morgan Points won")).toBe(true);
    await act(async () => vi.advanceTimersByTime(2500));
    expect(has("Live Challenge")).toBe(true);
    expect(has("Opponent")).toBe(true);
    expect(has("Opponent: Q1")).toBe(true); // the original status line
    expect(has("AI") || has("Bola is thinking…")).toBe(false);
  });

  it("an AI game plays like a normal match: AI tag, live status, no Morgan Points", async () => {
    sessionStorage.setItem("currentMatch", JSON.stringify({
      matchId: "m2",
      player1: { name: "Ada", avatar: "" },
      player2: { userId: 900, name: "Zara", avatar: "", isBot: true },
      questions: [question],
      challengerId: 7,
      ai: { key: "zara", level: "rookie", categoryId: "c1", categoryName: "Arts" },
    }));
    await renderGame();
    await act(async () => vi.advanceTimersByTime(2100));
    expect(has("Friendly Challenge")).toBe(true);
    expect(has("Score")).toBe(true);
    expect(has("Morgan Points won")).toBe(false);
    await act(async () => vi.advanceTimersByTime(2500));
    expect(has("Live Challenge")).toBe(true);
    expect(has("AI")).toBe(true);
    expect(has("Zara is thinking…")).toBe(true);
    expect(has("Opponent: Q1")).toBe(false);
  });
});
