import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Poster from "../Poster";
import Stage from "../Stage";
import ChallengeSheet from "../ChallengeSheet";
import { record } from "../record";
import ChallengeModal from "@/components/modals/ChallengeModal";
import ChallengeStatusModal from "@/components/modals/ChallengeStatusModal";
import IncomingChallengeModal from "@/components/modals/IncomingChallengeModal";
import ChallengeCard from "@/components/lobby/ChallengeCard";
import type { Challenge } from "@/lib/api/lobby";

vi.mock("@/hooks/useChallenge", () => ({
  useCategories: () => ({ data: { categories: [{ id: "c1", name: "Science" }, { id: "c2", name: "Arts" }] }, isLoading: false }),
}));

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const kemi = { name: "Kemi", avatar: "" };

describe("players", () => {
  it("wins and losses read as words", () => {
    expect(record(1, 1)).toBe("1 win, 1 loss");
    expect(record(1200, 0)).toBe("1,200 wins, 0 losses");
  });

  it("a poster challenges, and Message doesn't also challenge", () => {
    const onChallenge = vi.fn();
    const onMessage = vi.fn();
    render(<Poster name="Kemi" label="Kemi" onChallenge={onChallenge} onMessage={onMessage}>x</Poster>);
    fireEvent.click(button("Message Kemi"));
    expect(onMessage).toHaveBeenCalledTimes(1);
    expect(onChallenge).not.toHaveBeenCalled();
    fireEvent.click(button("Challenge Kemi"));
    expect(onChallenge).toHaveBeenCalledTimes(1);
  });

  it("the stage offers an invite when there is nobody to face", () => {
    const onInvite = vi.fn();
    render(<Stage me={{ name: "Ada", line: "No games yet" }} rival={null} onInvite={onInvite} />);
    fireEvent.click(button("Invite a friend"));
    expect(onInvite).toHaveBeenCalled();
    expect(screen.queryByText("Someone else")).toBeNull();
  });
});

describe("challenging a person", () => {
  it("sends the category and the points picked", () => {
    const onChallenge = vi.fn();
    render(<ChallengeModal player={kemi} onClose={vi.fn()} onChallenge={onChallenge} />);
    expect(button("Pick a category")).toBeDisabled();
    fireEvent.click(button("Science"));
    fireEvent.click(button("100 MP"));
    fireEvent.click(button("Challenge for 100 MP"));
    expect(onChallenge).toHaveBeenCalledWith({ categoryId: "c1", categoryName: "Science", wagerAmount: 100 });
  });

  it("a typed amount replaces the preset, and below zero is refused", () => {
    const onChallenge = vi.fn();
    render(<ChallengeModal player={kemi} onClose={vi.fn()} onChallenge={onChallenge} />);
    fireEvent.click(button("Arts"));
    fireEvent.click(button("50 MP"));
    const own = screen.getByLabelText("Your own amount in Morgan Points");
    fireEvent.change(own, { target: { value: "-5" } });
    fireEvent.click(button("Challenge Kemi"));
    expect(onChallenge).not.toHaveBeenCalled();
    fireEvent.change(own, { target: { value: "75" } });
    fireEvent.click(button("Challenge for 75 MP"));
    expect(onChallenge).toHaveBeenCalledWith({ categoryId: "c2", categoryName: "Arts", wagerAmount: 75 });
  });

  it("never shows made-up form results", () => {
    render(<ChallengeModal player={kemi} onClose={vi.fn()} onChallenge={vi.fn()} />);
    expect(screen.queryByText("Form")).toBeNull();
  });
});

describe("every step of a challenge", () => {
  afterEach(() => vi.useRealTimers());
  const base = { player: kemi, categories: ["Science"], wagerAmount: 100, onClose: vi.fn() };

  it("confirm, rejected and counter offer call the right action", () => {
    const fns = { onConfirm: vi.fn(), onCancel: vi.fn(), onEditTerms: vi.fn(), onBackToLobby: vi.fn(), onAcceptCounter: vi.fn(), onDeclineCounter: vi.fn() };
    const { rerender } = render(<ChallengeStatusModal type="confirm" {...base} {...fns} />);
    fireEvent.click(button("Yes, challenge"));
    fireEvent.click(button("Not now"));
    rerender(<ChallengeStatusModal type="rejected" {...base} {...fns} />);
    fireEvent.click(button("Change the terms"));
    fireEvent.click(button("Back to lobby"));
    rerender(<ChallengeStatusModal type="counter" counterAmount={250} {...base} {...fns} />);
    fireEvent.click(button("Accept 250 MP"));
    fireEvent.click(button("Decline"));
    Object.values(fns).forEach((fn) => expect(fn).toHaveBeenCalledTimes(1));
  });

  it("can't be sent twice, and shows why it failed", () => {
    render(<ChallengeStatusModal type="confirm" {...base} error="Not enough points" />);
    expect(button("Yes, challenge")).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent("Not enough points");
  });

  it("waiting counts down, then times out; Escape can't lose the challenge", () => {
    vi.useFakeTimers();
    const onTimeout = vi.fn();
    const onClose = vi.fn();
    render(<ChallengeStatusModal type="waiting" {...base} onClose={onClose} onTimeout={onTimeout} />);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
    for (let i = 0; i < 58; i++) act(() => vi.advanceTimersByTime(1000));
    expect(onTimeout).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1000));
    expect(onTimeout).toHaveBeenCalled();
  });
});

describe("being challenged", () => {
  const props = { challenger: { name: "Kemi", avatar: "" }, me: { name: "Ada", avatar: "" }, categories: ["Science"], wagerAmount: 50 };

  it("accept, decline and offer different points", () => {
    const fns = { onAccept: vi.fn(), onDecline: vi.fn(), onCounter: vi.fn(), onClose: vi.fn() };
    render(<IncomingChallengeModal {...props} {...fns} />);
    fireEvent.click(button("Accept"));
    fireEvent.click(button("Decline"));
    fireEvent.click(button("Change points"));
    fireEvent.click(button("200 MP"));
    fireEvent.click(button("Offer 200 MP"));
    expect(fns.onAccept).toHaveBeenCalledTimes(1);
    expect(fns.onDecline).toHaveBeenCalledTimes(1);
    expect(fns.onCounter).toHaveBeenCalledWith(200);
  });
});

describe("challenge board card", () => {
  const challenge = { id: "x", creatorId: 1, creatorUsername: "kemi", categoryName: "Science", wagerAmount: 200, expiresAt: new Date(Date.now() + 600_000).toISOString() } as Challenge;

  it("accepts when the player can afford it, and says what is missing when not", () => {
    const onAccept = vi.fn();
    const { rerender } = render(<ChallengeCard challenge={challenge} onAccept={onAccept} onDecline={vi.fn()} userBalance={500} />);
    fireEvent.click(button("Accept"));
    expect(onAccept).toHaveBeenCalledWith("x");
    rerender(<ChallengeCard challenge={challenge} onAccept={onAccept} onDecline={vi.fn()} userBalance={100} />);
    expect(button("Need 200 MP")).toBeDisabled();
  });
});

describe("sheet", () => {
  it("Escape closes it when it may close", () => {
    const onClose = vi.fn();
    render(<ChallengeSheet label="x" opponent={kemi} onClose={onClose}>hi</ChallengeSheet>);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
