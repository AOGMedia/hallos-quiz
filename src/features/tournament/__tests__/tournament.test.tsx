/** Tournaments: the facts shown, joining with real numbers, standings, and playing a round through a fake server. */
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Tournament } from "@/lib/api/tournament";
import TournamentGameplay from "@/pages/TournamentGameplay";
import { ordinal, pickHero, placed, poolText, prizes, roundNow, spent, timeLeft } from "../facts";
import OnePage from "../OnePage";
import Standings from "../Standings";
import Stepper from "../Stepper";
import { totals } from "../useMine";

const { wire, hear } = vi.hoisted(() => {
  const on: Record<string, ((d: unknown) => void) | undefined> = {};
  const hear = (name: string) => (h: (d: unknown) => void) => { on[name] = h; return () => {}; };
  return { hear, wire: {
  on,
  submit: vi.fn(),
  register: vi.fn(),
  join: vi.fn(),
  round: { data: undefined as unknown, isLoading: false },
  detail: undefined as unknown,
  board: undefined as unknown,
  balance: "100.00",
  } };
});

vi.mock("@/lib/socket/events", () => ({
  onRoundEndedScoped: hear("ended"),
  onTournamentAnswerRecordedScoped: hear("recorded"),
  onParticipantEliminated: hear("eliminated"),
  onTournamentStateRestored: hear("restored"),
}));
vi.mock("@/lib/socket/socket", () => ({ onConnectionChange: () => () => {} }));
vi.mock("@/lib/socket/tournamentEmitters", () => ({ joinTournament: wire.join, leaveTournament: vi.fn(), submitTournamentAnswer: wire.submit }));
vi.mock("@/lib/auth/currentUser", () => ({ getMyUserId: () => 7 }));
vi.mock("@/lib/soundEngine", () => ({ soundEngine: { muted: true, tone: vi.fn(), play: vi.fn() } }));
vi.mock("@/hooks/useChutaWallet", () => ({ useChutaBalance: () => ({ data: { balance: wire.balance } }) }));
vi.mock("@/hooks/useTournament", () => ({
  useTournamentRound: () => ({ ...wire.round, refetch: vi.fn() }),
  useTournamentDetail: () => ({ data: wire.detail, isLoading: false, isError: false, refetch: vi.fn() }),
  useTournamentLeaderboard: () => ({ data: wire.board, isLoading: false, isError: false, refetch: vi.fn() }),
  useForfeitTournament: () => ({ mutate: vi.fn(), isPending: false }),
  useRegisterTournament: () => ({ mutate: wire.register, isPending: false, error: null }),
  useUnregisterTournament: () => ({ mutate: vi.fn(), isPending: false, error: null }),
}));

const wrap = (ui: JSX.Element) => render(<QueryClientProvider client={new QueryClient()}><MemoryRouter>{ui}</MemoryRouter></QueryClientProvider>);
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const has = (text: string | RegExp) => screen.queryAllByText(text).length > 0;
const tick = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

const soon = new Date(Date.now() + 3600_000).toISOString();
const cup = {
  id: "t1", name: "Friday Cup", format: "classic", status: "open", entryFee: "50.00", prizePool: "200.00",
  currentParticipants: 4, minParticipants: 2, maxParticipants: 10, registrationDeadline: soon, startTime: soon,
  prizeDistribution: { first: 60, second: 30, third: 10 }, totalRounds: 2, participants: [],
} as unknown as Tournament;

beforeEach(() => {
  wire.detail = { tournament: cup, participantCount: 4, prizePool: "200.00", isRegistered: false, participantsHidden: true };
  wire.balance = "100.00";
  wire.round = { data: undefined, isLoading: false };
});

describe("facts", () => {
  it("reads places, time and prizes the way the server pays them", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 112].map(ordinal)).toEqual(["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "112th"]);
    expect(timeLeft(90_061_000)).toBe("1d 1h");
    expect(timeLeft(65_000)).toBe("1m 5s");
    expect(timeLeft(0)).toBeNull();
    expect(spent(65_400)).toBe("1m 5s");
    expect(prizes("33.00", cup.prizeDistribution).map((p) => p.amount)).toEqual([19, 9, 3]);
  });
  it("a paid one with nobody in yet isn't for fun, and old rounds without places still get them", () => {
    expect(poolText("0.00", "20.00")).toBe("0 MP");
    expect(poolText("0.00", "0.00")).toBe("For fun");
    const old = [{ score: 5, rank: null }, { score: 0, rank: null, bye: true }, { score: 9, rank: null }];
    expect(placed(old).map((r) => [r.score, r.rank])).toEqual([[9, 1], [5, 2], [0, null]]);
  });
  it("round 1 is round 1 while the server still says 0", () => {
    expect(roundNow({ currentRound: 0, totalRounds: 3 })).toBe(1);
    expect(roundNow({ currentRound: 4, totalRounds: 3 })).toBe(3);
  });
  it("features the biggest pool you can still join, comparing numbers and not text", () => {
    const list = [cup, { ...cup, id: "big", prizePool: "1000.00" }, { ...cup, id: "full", prizePool: "9000.00", currentParticipants: 10 }] as Tournament[];
    expect(pickHero(list)?.id).toBe("big");
  });
  it("adds up what you won after entries, leaving cancelled ones out", () => {
    const p = (status: string, placement: number | null, prizeWon: string) => ({ placement, prizeWon, tournament: { ...cup, status } }) as never;
    expect(totals([p("completed", 1, "120.00"), p("completed", null, "0.00"), p("cancelled", null, "0.00")])).toEqual({ finished: 2, won: 1, topThree: 1, mp: 20 });
  });
});

describe("one tournament", () => {
  const page = () => wrap(<OnePage id="t1" onBack={() => {}} onStandings={() => {}} />);
  it("shows the cost before it moves any Morgan Points", () => {
    page();
    fireEvent.click(button("Join for 50 MP"));
    expect(wire.register).not.toHaveBeenCalled();
    expect(has("50 MP")).toBe(true); // what's left
    fireEvent.click(button("Pay 50 MP and join"));
    expect(wire.register).toHaveBeenCalledTimes(1);
  });
  it("sends you to the wallet when you're short", () => {
    wire.balance = "20.00";
    page();
    expect(button("Get Morgan Points")).toBeEnabled();
    expect(has("You have 20")).toBe(true);
  });
  it("says so when it is full", () => {
    wire.detail = { ...(wire.detail as object), participantCount: 10 };
    page();
    expect(button("It's full")).toBeDisabled();
  });
});

describe("standings", () => {
  const p = (userId: number, nickname: string, rank: number, totalScore: number, extra = {}) => ({ userId, nickname, rank, totalScore, averageTime: "5.20", status: "active", currentRound: 1, prizeWon: null, placement: null, ...extra });
  it("two finished players, with amounts and times that arrive as text", () => {
    wire.board = { status: "completed", totalRounds: 1, currentRound: 0, participants: [p(7, "Ada", 1, 80, { prizeWon: "60.00", placement: 1 }), p(8, "Bola", 2, 60, { prizeWon: "30.00", placement: 2 })] };
    wrap(<Standings id="t1" onBack={() => {}} />);
    expect(has("Winner")).toBe(true);
    expect(has("+60 MP")).toBe(true);
    expect(has("5.2s a question")).toBe(true);
    expect(button("Round 1")).toBeInTheDocument();
  });
  it("says how far behind you are, and only offers rounds that are over", () => {
    wire.board = { status: "in_progress", totalRounds: 3, currentRound: 2, participants: [p(8, "Bola", 1, 90), p(7, "Ada", 2, 80)] };
    wrap(<Standings id="t1" onBack={() => {}} />);
    expect(has(/10 points behind Bola/)).toBe(true);
    expect(button("Round 1")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Round 2" })).toBeNull();
  });
});

it("only a player still in it is told about the next round", () => {
  const p = (userId: number, status: string) => ({ userId, nickname: `P${userId}`, rank: 1, totalScore: 5, averageTime: null, status, currentRound: 1, prizeWon: null, placement: null });
  const open = (list: object[]) => {
    wire.join.mockClear();
    wire.board = { status: "in_progress", totalRounds: 3, currentRound: 2, participants: list };
    wrap(<Standings id="t1" onBack={() => {}} />).unmount();
    return wire.join.mock.calls.length;
  };
  expect(open([p(7, "active"), p(8, "active")])).toBe(1);
  expect(open([p(7, "eliminated"), p(8, "active")])).toBe(0); // knocked out
  expect(open([p(8, "active"), p(9, "active")])).toBe(0); // only watching
});

it("a typed number is only checked when you leave it", () => {
  const onChange = vi.fn();
  render(<Stepper label="Players" value={4} min={2} max={10} onChange={onChange} />);
  const box = screen.getByRole("textbox", { name: "Players" });
  fireEvent.change(box, { target: { value: "" } });
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.change(box, { target: { value: "500" } });
  fireEvent.blur(box);
  expect(onChange).toHaveBeenCalledWith(10);
});

describe("playing a round", () => {
  const questions = (r: number) => [1, 2].map((n) => ({ id: `r${r}q${n}`, questionText: `Round ${r} question ${n}`, options: { a: "one", b: "two" }, difficulty: "easy" }));
  const store = (r: number, extra = {}) =>
    sessionStorage.setItem("currentTournamentRound", JSON.stringify({ tournamentId: "t1", roundNumber: r, format: "classic", questions: questions(r), timeLimit: 10, ...extra }));
  let goTo: (path: string) => void;
  const Page = () => { goTo = useNavigate(); return <TournamentGameplay />; };
  const right = (questionId: string) => act(() => wire.on.recorded!({ questionId, correct: true, correctAnswer: "b", pointsEarned: 8 }));

  beforeEach(() => { vi.useFakeTimers(); sessionStorage.clear(); wire.submit.mockClear(); wire.board = undefined; });
  afterEach(() => vi.useRealTimers());

  it("goes from question to question, to the results, and on to a round that starts while it is open", async () => {
    store(1);
    wrap(<Page />);
    fireEvent.click(button(/two/));
    fireEvent.click(button(/one/)); // too late
    expect(wire.submit).toHaveBeenCalledTimes(1);
    right("r1q1");
    expect(has("+8, nice and fast")).toBe(true);
    await tick(1500);
    expect(has("Round 1 question 2")).toBe(true);
    await tick(10_000); // nobody taps
    expect(wire.submit).toHaveBeenLastCalledWith(expect.objectContaining({ questionId: "r1q2", answerId: "timeout", answerSeconds: 10 }));
    await tick(1500);
    expect(has("All done. You scored 8")).toBe(true);
    act(() => wire.on.ended!({ tournamentId: "t1", roundNumber: 1, results: [{ userId: 7, rank: 1, score: 8, completionTime: 12000 }], nextRoundInMs: 8000 }));
    expect(has("Round 1 is over")).toBe(true);
    expect(screen.getByRole("timer")).toHaveTextContent("Round 2 starts in 8");
    await tick(3000);
    expect(screen.getByRole("timer")).toHaveTextContent("Round 2 starts in 5");

    store(2);
    act(() => goTo("/tournament/play"));
    expect(has("Round 2 question 1")).toBe(true);
    expect(has("Round 1: you came 1st")).toBe(true);
  });

  it("a refresh picks up where you were, with your score", async () => {
    store(1);
    sessionStorage.setItem("tournamentRoundStarted", "t1:1");
    wire.round = { isLoading: false, data: { round: { status: "active", questions: questions(1), participants: [] }, myEntry: { answers: ["r1q1"], score: 8 } } };
    wrap(<Page />);
    expect(has("Round 1 question 2")).toBe(true);
    expect(has("8")).toBe(true);
  });

  it("only your own knock-out puts you out", () => {
    store(1);
    wrap(<Page />);
    act(() => wire.on.eliminated!({ tournamentId: "t1", userId: 99, roundNumber: 1 }));
    expect(has("Round 1 question 1")).toBe(true);
    act(() => wire.on.eliminated!({ tournamentId: "t1", userId: 7, roundNumber: 1 }));
    expect(has("You're out in round 1")).toBe(true);
  });
});
