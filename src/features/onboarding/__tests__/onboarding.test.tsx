import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Onboarding from "@/pages/Onboarding";
import ProfileSetup from "@/pages/ProfileSetup";
import { useQuizProfileStore } from "@/store/quizProfileStore";

const api = vi.hoisted(() => ({ me: 48 as number | null, check: vi.fn(), register: vi.fn(), profile: vi.fn() }));

vi.mock("@/lib/auth/currentUser", () => ({ getMyUserId: () => api.me }));
const signIn = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/signIn", () => ({ goSignIn: signIn }));
vi.mock("@/lib/soundEngine", () => ({ soundEngine: { play: vi.fn(), tone: vi.fn() } }));
vi.mock("@/lib/api/quizProfile", async (real) => ({
  ...(await real<object>()),
  checkNickname: api.check,
  registerQuizUser: api.register,
  fetchQuizProfile: api.profile,
}));

const failure = (message: string, status?: number) => Object.assign(new Error(message), { status });
const mine = { userId: 48, nickname: "Ada_1", avatarUrl: "https://api.dicebear.com/9.x/micah/svg?seed=Luna" };

beforeEach(() => {
  api.me = 48;
  api.check.mockReset().mockImplementation(async (nickname: string) => ({ success: true, available: nickname !== "BrainBlitz", nickname }));
  api.register.mockReset().mockImplementation(async (p: object) => ({ success: true, balance: 100, ...p }));
  api.profile.mockReset().mockRejectedValue(failure("Not found", 404));
  sessionStorage.clear();
  localStorage.clear();
  useQuizProfileStore.getState().clearProfile();
  window.scrollTo = vi.fn() as never;
});
afterEach(() => vi.useRealTimers());

const open = (path: string) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/" element={<Onboarding />} />
          <Route path="/profile" element={<ProfileSetup />} />
          <Route path="/lobby" element={<p>The lobby</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));
const typeName = (value: string) => fireEvent.change(screen.getByLabelText("Nickname"), { target: { value } });
const ready = async (name: string) => {
  typeName(name);
  await screen.findByText(`${name} is free`);
  fireEvent.click(screen.getByRole("checkbox"));
};

describe("first-time steps", () => {
  it("answers a question against Zara: you first, then both picks and the points", () => {
    vi.useFakeTimers();
    open("/");
    click("Get started");
    click(/Mercury/);
    expect(screen.getByText("Zara is choosing.")).toBeInTheDocument();
    expect(screen.queryByText(/Zara picked/)).toBeNull();
    expect(button(/Venus/)).toBeDisabled();
    act(() => { vi.advanceTimersByTime(1200); });
    expect(screen.getByText("Correct, +8")).toBeInTheDocument();
    expect(screen.getByText(/Zara picked Venus/)).toBeInTheDocument();
    click("Another one");
    click(/120/);
    act(() => { vi.advanceTimersByTime(1200); });
    expect(screen.getByText("It was 180")).toBeInTheDocument();
  });

  it("walks forward and back, and shows what losing costs", async () => {
    open("/");
    click("Get started");
    click("Skip");
    expect(screen.getByRole("heading", { name: "Make your player" })).toBeInTheDocument();
    click("Back");
    expect(screen.getByRole("heading", { name: "The winner takes it all" })).toBeInTheDocument();
    expect(screen.getByText("150 MP")).toBeInTheDocument();
    click("If you lose");
    expect(screen.getAllByText("50 MP")).toHaveLength(3);
    click("Back");
    click("Back");
    click("Leave the quiz");
    expect(screen.getByRole("dialog", { name: "Leave the quiz?" })).toBeInTheDocument();
    click("Stay");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("takes someone who has a player to the lobby, and tells someone who hasn't", async () => {
    const page = open("/");
    click("I already have a player");
    expect(await screen.findByText(/You don't have a player yet/)).toBeInTheDocument();
    page.unmount();

    api.profile.mockResolvedValue({ success: true, profile: mine });
    open("/");
    click("I already have a player");
    expect(await screen.findByText("The lobby")).toBeInTheDocument();
    expect(useQuizProfileStore.getState().profile?.nickname).toBe("Ada_1");
  });
});

describe("making your player", () => {
  it("won't save a short, spaced or taken name, or without the terms", async () => {
    open("/profile");
    expect(button("Start playing")).toBeDisabled();
    typeName("ab");
    expect(screen.getByText("At least 3 characters")).toBeInTheDocument();
    typeName("a b c");
    expect(screen.getByText(/No spaces/)).toBeInTheDocument();
    typeName("BrainBlitz");
    expect(await screen.findByText("BrainBlitz is taken. Try another one.")).toBeInTheDocument();
    typeName("Tobi_9");
    // The old answer must never stand in for the new name.
    expect(screen.getByText("Checking...")).toBeInTheDocument();
    await screen.findByText("Tobi_9 is free");
    expect(button("Start playing")).toBeDisabled();
    expect(screen.getByText("Tick the box above to start")).toBeInTheDocument();
  });

  it("saves the picture that was picked, shows You're in, then the lobby", async () => {
    open("/profile");
    await ready("Tobi_9");
    click("Robot");
    click("Picture 3");
    click("Start playing");
    expect(await screen.findByRole("heading", { name: "You're in, Tobi_9" })).toBeInTheDocument();
    const avatarUrl = "https://api.dicebear.com/9.x/bottts/svg?seed=Zara";
    expect(api.register).toHaveBeenCalledWith({ nickname: "Tobi_9", avatarUrl });
    expect(await screen.findByText("100 MP to play with", {}, { timeout: 3000 })).toBeInTheDocument();
    expect(JSON.parse(sessionStorage.getItem("userProfile")!)).toEqual({ nickname: "Tobi_9", avatar: avatarUrl });
    expect(useQuizProfileStore.getState()).toMatchObject({ isRegistered: true, ownerUserId: 48 });
    click("Find someone to play");
    expect(screen.getByText("The lobby")).toBeInTheDocument();
  });

  it("offers every character, and saves one picked from there", async () => {
    open("/profile");
    await ready("Tobi_9");
    click("Browse all");
    const all = within(screen.getByRole("dialog", { name: "All characters" }));
    expect(all.getAllByRole("button", { name: /^Character/ })).toHaveLength(24);
    fireEvent.click(all.getByRole("button", { name: "Sketch" }));
    fireEvent.click(all.getByRole("button", { name: "Show more" }));
    fireEvent.click(all.getByRole("button", { name: "Show more" }));
    expect(all.getAllByRole("button", { name: /^Character/ })).toHaveLength(60);
    expect(all.queryByRole("button", { name: "Show more" })).toBeNull();
    fireEvent.click(all.getByRole("button", { name: "Character 40" }));
    fireEvent.click(all.getByRole("button", { name: "Use this character" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button("Picture 1")).toHaveAttribute("aria-pressed", "true"); // brought to the front of the short list
    click("Start playing");
    await screen.findByRole("heading", { name: "You're in, Tobi_9" });
    expect(api.register).toHaveBeenCalledWith({ nickname: "Tobi_9", avatarUrl: "https://api.dicebear.com/9.x/lorelei/svg?seed=Tari" });
  });

  it("asks again for a picture that didn't come, and never shows a broken one", () => {
    vi.useFakeTimers();
    open("/profile");
    const img = () => button("Picture 2").querySelector("img")!;
    const first = img();
    fireEvent.error(first);
    expect(img()).toHaveStyle({ opacity: 0 });
    act(() => { vi.advanceTimersByTime(2000); });
    expect(img()).not.toBe(first);
    fireEvent.load(img());
    expect(img()).toHaveStyle({ opacity: 1 });
  });

  it("says when saving fails, keeps what was entered, and can try again", async () => {
    api.register.mockRejectedValueOnce(failure("Network Error"));
    open("/profile");
    await ready("Tobi_9");
    click("Start playing");
    expect(await screen.findByText("That didn't save. Check your connection and try again.")).toBeInTheDocument();
    click("Start playing");
    expect(await screen.findByRole("heading", { name: "You're in, Tobi_9" })).toBeInTheDocument();
  });

  it("takes someone who already has a player to it when the server says so", async () => {
    api.register.mockRejectedValue(failure("Initial bonus already credited", 409));
    api.profile.mockResolvedValue({ success: true, profile: mine });
    open("/profile");
    await ready("Tobi_9");
    click("Start playing");
    expect(await screen.findByText("The lobby")).toBeInTheDocument();
    expect(useQuizProfileStore.getState().profile?.nickname).toBe("Ada_1");
  });

  it("lets a failed name check be tried again, and says when signed out", async () => {
    api.check.mockRejectedValueOnce(failure("Network Error"));
    open("/profile");
    typeName("Tobi_9");
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Tobi_9 is free")).toBeInTheDocument();
    api.me = null;
    click(/Already have a player/);
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("You're signed out"));
    // ...and goes to sign in on Hallos, coming back to the lobby.
    expect(signIn).toHaveBeenCalledWith("/lobby");
  });
});
