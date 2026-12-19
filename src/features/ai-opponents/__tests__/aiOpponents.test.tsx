import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { toAiError, type AiOpponent } from "../api";
import { harderOpponent, nextLevel } from "../session";
import { aiAvatar, withAppAvatar } from "../avatars";
import { avatars } from "@/data/gameData";
import AiErrorState from "../AiErrorState";

const opp = (key: string, level: AiOpponent["level"], strong: string[] = []): AiOpponent => ({
  key, userId: 1, nickname: key, avatarUrl: "https://example/x.svg", level, levelLabel: level, tagline: "", strong, weak: [], isBot: true,
});

describe("reading server errors", () => {
  const rejected = (status: number, data: unknown) => ({ message: "x", status, response: { status, data } });

  it("keeps the server's code, message and wait", () => {
    expect(toAiError(rejected(429, { code: "HOURLY_LIMIT", message: "Take a break", retryAfterSeconds: 300 }))).toEqual({
      code: "HOURLY_LIMIT", message: "Take a break", retryAfterSeconds: 300, status: 429,
    });
  });

  it("anything unknown becomes a friendly generic error", () => {
    const e = toAiError(rejected(500, { message: "Internal" }));
    expect(e.code).toBe("UNEXPECTED");
    expect(toAiError(rejected(502, "<html>bad gateway</html>")).message).toBe("We couldn't start this game. Please try again.");
  });
});

describe("harder opponent", () => {
  const all = [opp("zara", "rookie"), opp("tunde", "pro", ["Sports"]), opp("leo", "pro", ["Science"]), opp("chidi", "genius")];
  it("one level up, preferring one strong in the category", () => {
    expect(harderOpponent(all, { key: "zara", level: "rookie", categoryId: "c", categoryName: "science" })?.key).toBe("leo");
    expect(harderOpponent(all, { key: "zara", level: "rookie", categoryId: "c", categoryName: "History" })?.key).toBe("tunde");
    expect(harderOpponent(all, { key: "leo", level: "pro", categoryId: "c", categoryName: "x" })?.key).toBe("chidi");
  });
  it("nothing above Genius", () => {
    expect(nextLevel("genius")).toBeNull();
    expect(harderOpponent(all, { key: "chidi", level: "genius", categoryId: "c", categoryName: "x" })).toBeNull();
  });
});

describe("avatars", () => {
  it("each AI player wears one of the app's own avatars, all different", () => {
    const keys = ["zara", "kemi", "tunde", "leo", "chidi", "sage"];
    const used = keys.map((k) => aiAvatar(k));
    used.forEach((a) => expect(avatars).toContain(a));
    expect(new Set(used).size).toBe(6);
    expect(withAppAvatar(opp("Zara", "rookie")).avatarUrl).toBe(avatars[0]);
    // Women's names wear the female-looking avatars (1 and 3)
    expect([aiAvatar("zara"), aiAvatar("kemi")]).toEqual([avatars[0], avatars[2]]);
  });
  it("an unknown player keeps the server's picture", () => {
    expect(withAppAvatar(opp("newbie", "pro")).avatarUrl).toBe("https://example/x.svg");
  });
});

describe("error screen", () => {
  afterEach(() => vi.useRealTimers());

  it("the hourly break only offers the way back", () => {
    const onClose = vi.fn();
    render(<AiErrorState error={{ code: "HOURLY_LIMIT", message: "Play again in 5 minutes.", retryAfterSeconds: 300 }} onRetry={vi.fn()} onPickCategory={vi.fn()} onClose={onClose} />);
    expect(screen.getByText("Time for a short break")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back to lobby" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("busy: Try again unlocks after the wait", () => {
    vi.useFakeTimers();
    const onRetry = vi.fn();
    render(<AiErrorState error={{ code: "AI_BUSY", message: "", retryAfterSeconds: 2 }} onRetry={onRetry} onPickCategory={vi.fn()} onClose={vi.fn()} />);
    const button = screen.getByRole("button", { name: /Try again in 2s/ });
    expect(button).toBeDisabled();
    act(() => vi.advanceTimersByTime(1000));
    act(() => vi.advanceTimersByTime(1000));
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalled();
  });

  it("a thin category asks for another one", () => {
    const onPick = vi.fn();
    render(<AiErrorState error={{ code: "THIN_CATEGORY", message: "" }} onRetry={vi.fn()} onPickCategory={onPick} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Choose a category" }));
    expect(onPick).toHaveBeenCalled();
  });
});
