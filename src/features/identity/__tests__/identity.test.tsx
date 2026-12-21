import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Identity from "@/pages/Identity";
import { daysUntilNicknameChange, pictureChoices, styleOf, timeAgo } from "../identity";

const store = vi.hoisted(() => ({ state: {} as Record<string, unknown> }));
const api = vi.hoisted(() => ({ save: vi.fn(), taken: ["BrainBlitz"], toast: vi.fn() }));

vi.mock("@/store/quizProfileStore", () => ({
  useQuizProfileStore: (pick?: (s: unknown) => unknown) => (pick ? pick(store.state) : store.state),
}));
vi.mock("@/lib/auth/currentUser", () => ({ getMyUserId: () => 48 }));
vi.mock("@/hooks/useLeaderboard", () => ({ useGlobalLeaderboard: () => ({ data: { userRank: 48 } }) }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: api.toast }) }));
vi.mock("@/hooks/useQuizProfile", () => ({
  useQuizProfileQuery: () => ({ isLoading: false }),
  useNicknameCheck: (name: string) => ({ data: name ? { available: !api.taken.includes(name) } : undefined, isFetching: false }),
  useUpdateQuizProfile: () => ({ mutate: api.save, isPending: false, error: null }),
}));

const profile = {
  userId: 48, nickname: "Ada", avatarUrl: "https://api.dicebear.com/9.x/lorelei/svg?seed=Ada",
  lobbyStats: { totalMatches: 17, wins: 15, losses: 2, winRate: 88.2, totalWinnings: 1300 },
  tournamentStats: { tournamentsEntered: 3, tournamentsWon: 0, top3Finishes: 1, totalPrizeMoney: 0 },
  overallStats: { totalQuestions: 184, correctAnswers: 137, accuracy: 74.4 },
  lastMatchAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(), lastTournamentAt: null,
};

beforeEach(() => {
  store.state = { profile: { ...profile }, isRegistered: true };
  api.save.mockReset();
  api.toast.mockReset();
});

const page = () => render(<MemoryRouter><Identity /></MemoryRouter>);
const button = (name: string | RegExp) => screen.getByRole("button", { name });

describe("game identity", () => {
  it("shows your record, every stat, your rank and when you last played", () => {
    page();
    expect(screen.getByText("88%")).toBeInTheDocument();
    expect(screen.getByText("17 matches against people. AI games stay off your record.")).toBeInTheDocument();
    expect(button("#48 on the leaderboard")).toBeInTheDocument();
    expect(screen.getByText("1,300")).toBeInTheDocument();
    expect(screen.getByText("74%")).toBeInTheDocument();
    expect(screen.getByText("Last match 2 hours ago")).toBeInTheDocument();
  });

  it("a taken nickname can't be saved; a free one saves with the picture picked", () => {
    page();
    fireEvent.click(button("Edit identity"));
    const sheet = screen.getByRole("dialog", { name: "Edit your game identity" });
    const name = within(sheet).getByLabelText("Nickname");
    fireEvent.change(name, { target: { value: "BrainBlitz" } });
    expect(within(sheet).getByText("BrainBlitz is taken. Try another one")).toBeInTheDocument();
    expect(within(sheet).getByRole("button", { name: "Save" })).toBeDisabled();

    fireEvent.change(name, { target: { value: "Ada_2" } });
    expect(within(sheet).getByText("Ada_2 is free")).toBeInTheDocument();
    fireEvent.click(within(sheet).getByRole("button", { name: "Robot" }));
    fireEvent.click(within(sheet).getByRole("button", { name: "Picture 2" }));
    fireEvent.click(within(sheet).getByRole("button", { name: "Save" }));
    expect(api.save).toHaveBeenCalledWith({ nickname: "Ada_2", avatarUrl: "https://api.dicebear.com/9.x/bottts/svg?seed=Felix" }, expect.anything());
  });

  it("a character from Browse all saves, and Escape closes only that window", () => {
    page();
    fireEvent.click(button("Edit identity"));
    fireEvent.click(button("Browse all"));
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "All characters" })).toBeNull();
    expect(screen.getByRole("dialog", { name: "Edit your game identity" })).toBeInTheDocument();
    fireEvent.click(button("Browse all"));
    fireEvent.click(button("Character 20"));
    fireEvent.click(button("Use this character"));
    fireEvent.click(button("Save"));
    expect(api.save).toHaveBeenCalledWith({ avatarUrl: "https://api.dicebear.com/9.x/lorelei/svg?seed=Frost" }, expect.anything());
  });

  it("a locked nickname says when it opens, and a new picture still saves alone", () => {
    store.state = { profile: { ...profile, nicknameChangedAt: new Date(Date.now() - 5 * 86400000).toISOString() }, isRegistered: true };
    page();
    fireEvent.click(button("Edit identity"));
    expect(screen.getByText("You can change it again in 9 days")).toBeInTheDocument();
    expect(screen.queryByLabelText("Nickname")).toBeNull();
    expect(button("Save")).toBeDisabled(); // nothing changed yet
    fireEvent.click(button("Picture 3"));
    fireEvent.click(button("Save"));
    expect(api.save.mock.calls[0][0]).toEqual({ avatarUrl: "https://api.dicebear.com/9.x/lorelei/svg?seed=Aneka" });
  });

  it("Escape closes the window", () => {
    page();
    fireEvent.click(button("Edit identity"));
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("someone without an identity is shown how to make one, with a picture", () => {
    store.state = { profile: null, isRegistered: false };
    page();
    expect(screen.getByText("No game identity yet")).toBeInTheDocument();
    expect(button("Create my identity")).toBeInTheDocument();
    expect(document.querySelector(".lb-none svg.art")).not.toBeNull();
  });
});

describe("the small rules", () => {
  it("nicknames change once every two weeks", () => {
    const now = Date.UTC(2026, 11, 21);
    expect(daysUntilNicknameChange(null, now)).toBe(0);
    expect(daysUntilNicknameChange(new Date(now - 13.5 * 86400000).toISOString(), now)).toBe(1);
    expect(daysUntilNicknameChange(new Date(now - 15 * 86400000).toISOString(), now)).toBe(0);
  });

  it("reads the style of a saved picture, and offers twelve starting with your name", () => {
    expect(styleOf("https://api.dicebear.com/9.x/pixel-art/svg?seed=x")).toBe("pixel-art");
    expect(styleOf("/avatars/avatar-1.png")).toBe("avataaars");
    const list = pictureChoices("Ada", "micah");
    expect(list).toHaveLength(12);
    expect(list[0]).toBe("https://api.dicebear.com/9.x/micah/svg?seed=Ada");
  });

  it("says when you last played in words", () => {
    const now = Date.UTC(2026, 11, 21, 12);
    expect(timeAgo(null, now)).toBeNull();
    expect(timeAgo(new Date(now - 30 * 1000).toISOString(), now)).toBe("just now");
    expect(timeAgo(new Date(now - 26 * 3600000).toISOString(), now)).toBe("yesterday");
    expect(timeAgo(new Date(now - 5 * 86400000).toISOString(), now)).toBe("5 days ago");
  });
});
