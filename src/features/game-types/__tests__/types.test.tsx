import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ChallengeModal from "@/components/modals/ChallengeModal";
import IncomingChallengeModal from "@/components/modals/IncomingChallengeModal";
import ChallengeCard from "@/components/lobby/ChallengeCard";
import { fromBoard } from "@/features/challenge/incoming";
import type { Challenge } from "@/lib/api/lobby";
import type { PairTypes } from "../api";

const pair = vi.hoisted(() => ({ data: undefined as PairTypes | undefined }));
vi.mock("../api", () => ({ usePairTypes: () => ({ data: pair.data }) }));
vi.mock("@/features/face-off/sounds", () => ({ sounds: { hop: vi.fn(), land: vi.fn() } }));
vi.mock("@/hooks/useChallenge", () => ({
  useCategories: () => ({ data: { categories: [{ id: "c1", name: "Science" }] }, isLoading: false }),
}));

const rules = (id: string) => [`${id} rule one`, `${id} rule two`];
const type = (id: "roulette" | "speed" | "sudden", at: number, mine: boolean, theirs: boolean) =>
  ({ id, name: { roulette: "Category roulette", speed: "Speed round", sudden: "Sudden death" }[id], clock: id === "speed" ? 5 : 10, rules: rules(id), at, mine, theirs });

const kemi = { name: "Kemi", avatar: "", userId: 5 };
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const radio = (name: string | RegExp) => screen.getByRole("radio", { name });

beforeEach(() => {
  pair.data = { off: false, types: [type("roulette", 4, true, true), type("speed", 15, true, false), type("sudden", 25, false, false)] };
});

describe("picking a type of game", () => {
  it("shows nothing when the server has them switched off, or for a player with no id", () => {
    pair.data = { off: true, types: [] };
    const { unmount } = render(<ChallengeModal player={kemi} onClose={vi.fn()} onChallenge={vi.fn()} />);
    expect(screen.queryByRole("radiogroup", { name: "Type of game" })).toBeNull();
    unmount();
    pair.data = { off: false, types: [type("roulette", 4, true, true)] };
    render(<ChallengeModal player={{ name: "Kemi", avatar: "" }} onClose={vi.fn()} onChallenge={vi.fn()} />);
    expect(screen.queryByRole("radiogroup", { name: "Type of game" })).toBeNull();
  });

  it("one lock for both players: says whose level is missing", () => {
    render(<ChallengeModal player={kemi} onClose={vi.fn()} onChallenge={vi.fn()} />);
    expect(radio("Speed round, Kemi hasn't reached level 15 yet")).toHaveAttribute("aria-disabled", "true");
    expect(radio("Sudden death, opens for you at level 25")).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(radio("Speed round, Kemi hasn't reached level 15 yet"));
    expect(radio(/^Normal/)).toHaveAttribute("aria-checked", "true");
  });

  it("category roulette: no category, free, and the type goes with it", () => {
    const onChallenge = vi.fn();
    render(<ChallengeModal player={kemi} onClose={vi.fn()} onChallenge={onChallenge} />);
    fireEvent.click(radio(/Category roulette/));
    expect(screen.queryByRole("button", { name: "Science" })).toBeNull();
    expect(screen.getByText("roulette rule one")).toBeInTheDocument();
    expect(screen.getByText(/Free match/)).toBeInTheDocument();
    fireEvent.click(button("Challenge Kemi"));
    expect(onChallenge).toHaveBeenCalledWith({ categoryId: "", categoryName: "Every question a surprise", wagerAmount: 0, mode: "roulette" });
  });

  it("an open type with a category is free, even if points were picked first", () => {
    pair.data = { off: false, types: [type("speed", 15, true, true)] };
    const onChallenge = vi.fn();
    render(<ChallengeModal player={kemi} onClose={vi.fn()} onChallenge={onChallenge} />);
    fireEvent.click(button("Science"));
    fireEvent.click(button("100 MP"));
    fireEvent.click(radio(/Speed round/));
    fireEvent.click(button("Challenge Kemi"));
    expect(onChallenge).toHaveBeenCalledWith({ categoryId: "c1", categoryName: "Science", wagerAmount: 0, mode: "speed" });
  });

  it("back to Normal sends no type at all", () => {
    const onChallenge = vi.fn();
    render(<ChallengeModal player={kemi} onClose={vi.fn()} onChallenge={onChallenge} />);
    fireEvent.click(radio(/Category roulette/));
    fireEvent.click(radio(/^Normal/));
    fireEvent.click(button("Science"));
    fireEvent.click(button("Challenge Kemi"));
    expect(onChallenge).toHaveBeenCalledWith({ categoryId: "c1", categoryName: "Science", wagerAmount: 0 });
  });
});

describe("being challenged to a type of game", () => {
  const base = { challenger: { name: "Ada", avatar: "" }, me: { name: "Kemi", avatar: "" }, categories: ["Science"], wagerAmount: 0, expiresInSeconds: 50, onAccept: vi.fn(), onDecline: vi.fn(), onCounter: vi.fn(), onClose: vi.fn() };

  it("says the type, and points can't be changed", () => {
    render(<IncomingChallengeModal {...base} gameType="sudden" />);
    const terms = screen.getByText("Type of game").closest("dl") as HTMLElement;
    expect(within(terms).getByText("Sudden death")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Change points" })).toBeNull();
  });

  it("a normal challenge is as before", () => {
    render(<IncomingChallengeModal {...base} />);
    expect(screen.queryByText("Type of game")).toBeNull();
    expect(button("Change points")).toBeInTheDocument();
  });

  it("a challenge missed live keeps its type", () => {
    const row = { id: "c1", challengerId: 9, challengerNickname: "Ada", opponentId: 7, wagerAmount: 0, categoryName: "Science", expiresAt: new Date(Date.now() + 50_000).toISOString(), gameType: type("speed", 15, true, true) } as unknown as Challenge;
    expect(fromBoard(row)?.gameType).toMatchObject({ id: "speed" });
    const plain = { ...row, gameType: undefined } as Challenge;
    expect(fromBoard(plain)).not.toHaveProperty("gameType");
  });

  it("the board card names the type", () => {
    const row = { id: "c1", challengerId: 9, challengerNickname: "Ada", opponentId: 7, wagerAmount: 0, categoryName: "Every question a surprise", expiresAt: new Date(Date.now() + 50_000).toISOString(), gameType: type("roulette", 4, true, true) } as unknown as Challenge;
    render(<ChallengeCard challenge={row} onAccept={vi.fn()} onDecline={vi.fn()} />);
    expect(screen.getByText(/^Category roulette, Every question a surprise/)).toBeInTheDocument();
  });
});
