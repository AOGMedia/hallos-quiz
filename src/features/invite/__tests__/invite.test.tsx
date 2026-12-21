import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import InviteLanding from "@/pages/InviteLanding";
import { getPendingInvite, setPendingInvite } from "@/lib/invite/pendingInvite";
import { useQuizProfileStore } from "@/store/quizProfileStore";
import InvitePops from "../InvitePops";
import InviteSheet from "../InviteSheet";
import { sentOn } from "../sentOn";

const api = vi.hoisted(() => ({
  me: 7 as number | null,
  resolve: vi.fn(), claim: vi.fn(), create: vi.fn(), mine: vi.fn(), revoke: vi.fn(), signin: vi.fn(),
  active: vi.fn(), profile: vi.fn(), balance: vi.fn(), join: vi.fn(),
  on: {} as Record<string, (p: unknown) => void>,
}));

vi.mock("@/lib/auth/currentUser", () => ({ getMyUserId: () => api.me }));
vi.mock("@/store/authStore", () => ({ getToken: () => (api.me ? "t" : null) }));
vi.mock("@/lib/soundEngine", () => ({ soundEngine: { play: vi.fn(), tone: vi.fn() } }));
vi.mock("@/lib/socket/emitters", () => ({ joinMatch: api.join }));
vi.mock("@/lib/socket/socket", () => ({ getSocket: () => ({ on: (e: string, f: (p: unknown) => void) => { api.on[e] = f; }, off: vi.fn() }) }));
vi.mock("@/lib/api/invite", () => ({
  resolveInvite: api.resolve, claimInvite: api.claim, createInvite: api.create, getMyInvites: api.mine, revokeInvite: api.revoke, redirectToSignin: api.signin,
}));
vi.mock("@/lib/api/lobby", () => ({
  getActiveMatch: api.active,
  fetchCategories: async () => ({ success: true, categories: [{ id: "c1", name: "Science" }] }),
}));
vi.mock("@/lib/api/quizProfile", () => ({ fetchQuizProfile: api.profile }));
vi.mock("@/lib/api/chutaWallet", () => ({ fetchChutaBalance: api.balance }));
vi.mock("@/features/ai-opponents/api", () => ({ getAiOpponents: async () => ({ enabled: true, opponents: [{ key: "zara" }] }), toAiError: (e: unknown) => e }));

const ada = { userId: 9, nickname: "Ada_Quiz", avatarUrl: "a.svg", online: true };
const invite = { success: true, found: true, valid: true, expired: false, revoked: false, wagerAmount: 50, categoryId: "c1", categoryName: "Science", inviter: ada };
const questions = [{ id: "q1", questionText: "?", options: { a: "1" } }];
const profile = { userId: 7, nickname: "Tobi_9", avatarUrl: "t.svg" };
const failure = (message: string, status?: number) => Object.assign(new Error(message), { status });

beforeEach(() => {
  api.me = 7;
  api.on = {};
  for (const f of [api.resolve, api.claim, api.create, api.mine, api.revoke, api.signin, api.active, api.profile, api.balance, api.join]) f.mockReset();
  api.resolve.mockResolvedValue(invite);
  api.balance.mockResolvedValue({ balance: 100 });
  api.active.mockResolvedValue({ match: null });
  api.profile.mockResolvedValue({ profile });
  api.create.mockResolvedValue({ inviteUrl: "https://x/i", whatsappUrl: "https://wa.me/?x", smsUri: "sms:?x", invite: {} });
  sessionStorage.clear();
  localStorage.clear();
  useQuizProfileStore.getState().clearProfile();
  useQuizProfileStore.getState().setProfile(profile as never);
});
afterEach(() => vi.useRealTimers());

const Where = () => {
  const { pathname, state } = useLocation();
  return <p data-testid="at">{pathname} {JSON.stringify(state)}</p>;
};
const show = (path: string, node?: React.ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>
        {node}
        <Where />
        <Routes>
          <Route path="/invite/:token" element={<InviteLanding />} />
          <Route path="*" element={null} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
const button = (name: string | RegExp) => screen.findByRole("button", { name });
const at = () => screen.getByTestId("at").textContent;
const stored = () => JSON.parse(sessionStorage.getItem("currentMatch") ?? "null");

describe("opening an invite", () => {
  it("takes nothing until they accept, then goes straight into the game", async () => {
    api.claim.mockResolvedValue({ success: true, outcome: "matched", matched: true, matchId: "m1", matchPayload: { questions, challenger: { userId: 9 } } });
    show("/invite/abc");
    const accept = await button("Accept and play");
    expect(screen.getByText("Your 50 MP goes in when the game starts.")).toBeTruthy();
    expect(screen.getByText("100 MP")).toBeTruthy();
    expect(api.claim).not.toHaveBeenCalled();
    fireEvent.click(accept);
    fireEvent.click(accept);
    await waitFor(() => expect(at()).toContain("/game"));
    expect(api.claim).toHaveBeenCalledTimes(1);
    expect(stored()).toMatchObject({ matchId: "m1", challengerId: 9, player1: { name: "Tobi_9" }, player2: { userId: 9, name: "Ada_Quiz" }, questions });
    expect(api.join).toHaveBeenCalledWith("m1");
    expect(getPendingInvite()).toBeNull();
  });

  it("keeps the invite for later on Not now", async () => {
    show("/invite/abc");
    fireEvent.click(await button("Not now"));
    expect(at()).toContain("/lobby");
    expect(api.claim).not.toHaveBeenCalled();
    expect(getPendingInvite()).toBe("abc");
  });

  it("opens the game again when it was accepted before, with real questions", async () => {
    api.claim.mockResolvedValue({ outcome: "matched", matched: true, matchId: "m1", alreadyClaimed: true });
    api.active.mockResolvedValue({ match: { matchId: "m1", challengerId: 9, questions, opponent: ada } });
    show("/invite/abc");
    fireEvent.click(await button("Accept and play"));
    await waitFor(() => expect(at()).toContain("/game"));
    expect(stored().questions).toEqual(questions);
  });

  it("says so when that game is already over", async () => {
    api.claim.mockResolvedValue({ outcome: "matched", matched: true, matchId: "m1", alreadyClaimed: true });
    show("/invite/abc");
    fireEvent.click(await button("Accept and play"));
    expect(await screen.findByText("That game is over")).toBeTruthy();
    expect(stored()).toBeNull();
  });

  it("offers Play now, and warns before leaving, when the game can't be opened yet", async () => {
    api.claim.mockResolvedValue({ outcome: "matched", matched: true, matchId: "m1", alreadyClaimed: true });
    api.active.mockRejectedValueOnce(failure("Network Error"));
    show("/invite/abc");
    fireEvent.click(await button("Accept and play"));
    fireEvent.click(await button("Not yet"));
    expect(screen.getByText("Leave this game?")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Leave" }));
    expect(at()).toContain("/lobby");
  });

  it("tells the friend when the game can't start now", async () => {
    api.resolve.mockResolvedValue({ ...invite, inviter: { ...ada, online: false } });
    api.claim.mockResolvedValue({ outcome: "pending_notify", matched: false, matchId: null });
    show("/invite/abc");
    fireEvent.click(await button("Accept"));
    expect(await screen.findByText("Ada_Quiz knows you're ready")).toBeTruthy();
    fireEvent.click(await button("Play an AI player"));
    expect(at()).toContain('"opponentKey":"zara"');
  });

  it("lets them try again when accepting fails", async () => {
    api.claim.mockRejectedValueOnce(failure("Network Error")).mockResolvedValue({ outcome: "pending_notify", matched: false });
    show("/invite/abc");
    fireEvent.click(await button("Accept and play"));
    expect((await screen.findByRole("alert")).textContent).toContain("didn't go through");
    fireEvent.click(await button("Try again"));
    expect(await screen.findByText("Ada_Quiz knows you're ready")).toBeTruthy();
  });

  it("doesn't offer a game they can't pay for", async () => {
    api.balance.mockResolvedValue({ balance: "20.00" });
    show("/invite/abc");
    expect(await screen.findByText("You have 20 MP and this game needs 50.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Accept/ })).toBeNull();
  });

  it("asks people who are signed out to sign in, or sign up", async () => {
    api.me = null;
    show("/invite/abc");
    fireEvent.click(await button("Sign in to play"));
    expect(api.signin).toHaveBeenCalledWith("abc");
    fireEvent.click(await button("Create an account"));
    expect(api.signin).toHaveBeenLastCalledWith("abc", "signup");
  });

  it("finds a player made on another device before asking for a new one", async () => {
    useQuizProfileStore.getState().clearProfile();
    show("/invite/abc");
    expect(await button("Accept and play")).toBeTruthy();
    expect(screen.getByText("Tobi_9")).toBeTruthy();
  });

  it("sends people with no player to make one", async () => {
    useQuizProfileStore.getState().clearProfile();
    api.profile.mockRejectedValue(failure("Not found", 404));
    show("/invite/abc");
    fireEvent.click(await button("Make your player"));
    expect(at()).toContain("/profile");
    expect(getPendingInvite()).toBe("abc");
  });

  it("tells a broken link, an ended one and a lost connection apart", async () => {
    api.resolve.mockRejectedValue(failure("Invite not found", 404));
    const first = show("/invite/abc");
    expect(await screen.findByText("This link doesn't work")).toBeTruthy();
    expect(getPendingInvite()).toBeNull();
    first.unmount();

    api.resolve.mockResolvedValue({ ...invite, valid: false, expired: true });
    const second = show("/invite/abc");
    expect(await screen.findByText("This invite has ended")).toBeTruthy();
    expect(getPendingInvite()).toBeNull();
    second.unmount();

    api.resolve.mockRejectedValueOnce(failure("Network Error")).mockResolvedValue(invite);
    show("/invite/abc");
    fireEvent.click(await button("Try again"));
    expect(await button("Accept and play")).toBeTruthy();
  });

  it("never accepts your own invite, and opens its game when one is on", async () => {
    api.me = 9;
    const first = show("/invite/abc");
    expect(await screen.findByText("This is your own invite")).toBeTruthy();
    expect(api.claim).not.toHaveBeenCalled();
    first.unmount();

    api.active.mockResolvedValue({ match: { matchId: "m2", challengerId: 9, questions, opponent: { userId: 7, nickname: "Tobi_9", avatarUrl: null } } });
    sessionStorage.clear();
    useQuizProfileStore.getState().clearProfile(); // opened from the email, on another device
    api.profile.mockResolvedValue({ profile: { userId: 9, nickname: "Ada_Quiz", avatarUrl: "a.svg" } });
    show("/invite/abc");
    fireEvent.click(await button("Play now"));
    await waitFor(() => expect(at()).toContain("/game"));
    expect(stored()).toMatchObject({ matchId: "m2", challengerId: 9, player1: { name: "Ada_Quiz" }, player2: { userId: 7 } });
  });
});

describe("sending an invite", () => {
  const sheet = () => show("/lobby", <InviteSheet me={{ name: "Tobi_9", avatar: "" }} onClose={() => {}} />);

  it("makes one link only when it's needed, and uses it again", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    sheet();
    expect(api.create).not.toHaveBeenCalled();
    fireEvent.click(await button("Copy link"));
    expect(await screen.findByText("Link copied")).toBeTruthy();
    fireEvent.click(await button("Copy link"));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(2));
    expect(api.create).toHaveBeenCalledTimes(1);
    expect(api.create).toHaveBeenCalledWith({ channel: "link" });
  });

  it("opens WhatsApp from the tap itself", async () => {
    const tab = { location: { href: "" }, opener: 1, close: vi.fn() };
    const open = vi.spyOn(window, "open").mockReturnValue(tab as never);
    sheet();
    fireEvent.click(await button("Send on WhatsApp"));
    expect(open).toHaveBeenCalledWith("about:blank", "_blank");
    await waitFor(() => expect(tab.location.href).toBe("https://wa.me/?x"));
    open.mockRestore();
  });

  it("needs a category, and no more points than they have", async () => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
    sheet();
    fireEvent.click(await button(/Set up a game/));
    expect((await button("Pick a category") as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(await button("Science"));
    fireEvent.change(screen.getByLabelText("Another amount in Morgan Points"), { target: { value: "900" } });
    expect((await screen.findByRole("alert")).textContent).toContain("You have 100 MP");
    expect((await button("Copy link") as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(await button("50 MP"));
    expect(screen.getByText("100 MP to the winner")).toBeTruthy();
    fireEvent.click(await button("Copy link"));
    await waitFor(() => expect(api.create).toHaveBeenCalledWith({ channel: "link", categoryId: "c1", wagerAmount: 50 }));
  });

  it("lists what was sent and cancels it", async () => {
    const row = { id: "i1", categoryId: "c1", wagerAmount: "50.00", clicksCount: 3, claimsCount: 0, status: "active", createdAt: new Date().toISOString() };
    api.mine.mockResolvedValue({ invites: [row, { ...row, id: "i2", categoryId: null, status: "expired", claimsCount: 2, clicksCount: 0 }], totalPages: 1 });
    api.revoke.mockResolvedValue({ success: true });
    sheet();
    fireEvent.click(await screen.findByRole("tab", { name: "My invites" }));
    expect(await screen.findByText("Science, 50 MP each")).toBeTruthy();
    expect(screen.getByText("Opened 3 times. Sent today")).toBeTruthy();
    expect(screen.getByText("2 joined")).toBeTruthy();
    fireEvent.click(await button(/Cancel invite/));
    await waitFor(() => expect(api.revoke).toHaveBeenCalledWith("i1"));
  });

  it("writes dates the way people say them", () => {
    const now = new Date(2026, 11, 21, 9);
    expect(sentOn(new Date(2026, 11, 20, 23).toISOString(), now)).toBe("yesterday");
    expect(sentOn(new Date(2026, 11, 12).toISOString(), now)).toBe("12 Dec");
    expect(sentOn(new Date(2025, 10, 2).toISOString(), now)).toBe("2 Nov 2025");
  });
});

describe("messages about invites", () => {
  const joined = { inviteId: "i1", friendName: "Bola", inviteeUserId: 12, matched: false, matchId: null };
  const tell = (p: object) => act(() => api.on.quiz_invite_claimed(p));

  it("offers to challenge a friend who joined", async () => {
    show("/wallet", <InvitePops />);
    tell(joined);
    expect(await screen.findByText("Bola joined")).toBeTruthy();
    fireEvent.click(await button("Challenge"));
    expect(at()).toContain('/lobby {"challenge":{"userId":12');
    expect(screen.queryByText("Bola joined")).toBeNull();
  });

  it("waits until the game they're playing is done", () => {
    show("/game", <InvitePops />);
    tell(joined);
    expect(screen.queryByText("Bola joined")).toBeNull();
  });

  it("takes them into a started game from any page, once the lobby had its chance", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    api.active.mockResolvedValue({ match: { matchId: "m3", challengerId: 7, questions, opponent: { userId: 12, nickname: "Bola", avatarUrl: null } } });
    show("/leaderboard", <InvitePops />);
    tell({ ...joined, matched: true, matchId: "m3" });
    expect(screen.queryByText("Bola accepted")).toBeNull();
    act(() => { vi.advanceTimersByTime(1600); });
    fireEvent.click(await button("Play now"));
    await waitFor(() => expect(at()).toContain("/game"));
    expect(stored().matchId).toBe("m3");
    expect(screen.queryByText("Bola accepted")).toBeNull();
  });

  it("says nothing when the lobby already opened that game", () => {
    vi.useFakeTimers();
    show("/game", <InvitePops />);
    sessionStorage.setItem("currentMatch", JSON.stringify({ matchId: "m3" }));
    tell({ ...joined, matched: true, matchId: "m3" });
    act(() => { vi.advanceTimersByTime(1600); });
    expect(screen.queryByText("Bola accepted")).toBeNull();
  });

  it("reminds them of an invite they haven't answered", async () => {
    setPendingInvite("abc");
    show("/lobby", <InvitePops />);
    fireEvent.click(await button("Open"));
    expect(at()).toContain("/invite/abc");
  });
});
