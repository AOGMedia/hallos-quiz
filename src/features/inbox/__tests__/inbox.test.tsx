import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import NotificationBell from "../NotificationBell";
import { kindOf, safeRoute } from "../kinds";

const api = vi.hoisted(() => ({
  notes: vi.fn(), unread: vi.fn(), read: vi.fn(), prefs: vi.fn(), save: vi.fn(), tone: vi.fn(),
  on: {} as Record<string, (p: unknown) => void>,
}));

vi.mock("@/lib/soundEngine", () => ({ soundEngine: { tone: api.tone } }));
vi.mock("@/lib/socket/socket", () => ({ getSocket: () => ({ on: (e: string, f: (p: unknown) => void) => { api.on[e] = f; }, off: vi.fn() }) }));
vi.mock("@/lib/api/inbox", () => ({
  getNotes: api.notes, getUnreadNotes: api.unread, markNotesRead: api.read, getNotePrefs: api.prefs, saveNotePrefs: api.save,
}));

const MIN = 60_000;
/** Yesterday at noon, local time: "Yesterday" whatever the hour the tests run. */
const yesterdayNoon = () => { const d = new Date(); d.setDate(d.getDate() - 1); d.setHours(12, 0, 0, 0); return d.toISOString(); };
const note = (id: string, over: object = {}) => ({
  id, kind: "quiz.match_won", title: `Note ${id}`, body: "The MP is in your wallet.", url: "/wallet", read: false,
  createdAt: new Date(Date.now() - 5 * MIN).toISOString(), ...over,
});
const PREFS = { challenges: { app: true, email: false }, money: { app: true, email: true }, events: { app: true, email: false }, progress: { app: true, email: false } };

const Where = () => <span data-testid="at">{useLocation().pathname}</span>;
const show = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={["/lobby"]}>
        <NotificationBell />
        <Where />
        <Routes><Route path="*" element={null} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
const bell = () => screen.getByRole("button", { name: /^Notifications/ });

beforeEach(() => {
  api.on = {};
  api.unread.mockResolvedValue(2);
  api.notes.mockResolvedValue({ items: [note("a"), note("b", { kind: "quiz.challenge_missed", title: "You missed a challenge from Sade", url: "/lobby" }), note("c", { read: true, createdAt: yesterdayNoon() })], unread: 2, more: false });
  api.read.mockResolvedValue(undefined);
  api.prefs.mockResolvedValue(PREFS);
  api.save.mockImplementation(async (c: object) => ({ ...PREFS, ...c }));
});
afterEach(() => vi.clearAllMocks());

describe("the bell", () => {
  it("shows the unread count without loading the list", async () => {
    show();
    await waitFor(() => expect(bell()).toHaveAttribute("data-n", "2"));
    expect(bell()).toHaveAccessibleName("Notifications, 2 unread");
    expect(api.notes).not.toHaveBeenCalled();
  });

  it("opens the list grouped by day, and a tap marks it read and goes where it points", async () => {
    show();
    fireEvent.click(bell());
    const panel = await screen.findByRole("dialog", { name: "Notifications" });
    await within(panel).findByText("Note a");
    expect(within(panel).getByText("Today")).toBeInTheDocument();
    expect(within(panel).getByText("Yesterday")).toBeInTheDocument();
    expect(within(panel).getByText("Challenge back")).toBeInTheDocument();

    fireEvent.click(within(panel).getByText("You missed a challenge from Sade"));
    await waitFor(() => expect(api.read).toHaveBeenCalledWith(["b"]));
    expect(screen.getByTestId("at")).toHaveTextContent("/lobby");
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(bell()).toHaveAttribute("data-n", "1"));
  });

  it("filters, and marks everything read at once", async () => {
    show();
    fireEvent.click(bell());
    const panel = await screen.findByRole("dialog", { name: "Notifications" });
    await within(panel).findByText("Note a");
    fireEvent.click(within(panel).getByRole("button", { name: "Challenges" }));
    expect(within(panel).queryByText("Note a")).toBeNull();
    expect(within(panel).getByText("You missed a challenge from Sade")).toBeInTheDocument();

    fireEvent.click(within(panel).getByRole("button", { name: "Mark all as read" }));
    await waitFor(() => expect(api.read).toHaveBeenCalledWith(undefined));
    await waitFor(() => expect(bell()).toHaveAttribute("data-n", "0"));
    fireEvent.click(within(panel).getByRole("button", { name: "Unread" }));
    expect(within(panel).getByText("All caught up")).toBeInTheDocument();
  });

  it("an empty list gets its drawing and a plain line", async () => {
    api.unread.mockResolvedValue(0);
    api.notes.mockResolvedValue({ items: [], unread: 0, more: false });
    show();
    fireEvent.click(bell());
    expect(await screen.findByText("Nothing here yet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mark all as read" })).toBeDisabled();
  });

  it("a live push adds one to the count, chimes, and slides in until tapped", async () => {
    show();
    await waitFor(() => expect(bell()).toHaveAttribute("data-n", "2"));
    act(() => api.on.quiz_notification(note("z", { title: "You came 1st in Friday cup, +3,000 MP", kind: "quiz.tournament_prize" })));
    expect(bell()).toHaveAttribute("data-n", "3");
    expect(api.tone).toHaveBeenCalled();
    const ping = screen.getByRole("status");
    expect(ping).toHaveTextContent("You came 1st in Friday cup");
    fireEvent.click(ping);
    await waitFor(() => expect(api.read).toHaveBeenCalledWith(["z"]));
    expect(screen.getByTestId("at")).toHaveTextContent("/wallet");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("ignores a malformed push", async () => {
    show();
    await waitFor(() => expect(bell()).toHaveAttribute("data-n", "2"));
    act(() => api.on.quiz_notification({ nope: true }));
    expect(bell()).toHaveAttribute("data-n", "2");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("settings: each switch saves as it's tapped", async () => {
    show();
    fireEvent.click(bell());
    fireEvent.click(await screen.findByRole("button", { name: "Settings" }));
    const email = await screen.findByRole("switch", { name: "Money and clubs, Email" });
    await waitFor(() => expect(email).toHaveAttribute("aria-checked", "true"));
    fireEvent.click(email);
    await waitFor(() => expect(email).toHaveAttribute("aria-checked", "false"));
    await waitFor(() => expect(api.save).toHaveBeenCalledWith({ money: { email: false } }));
  });
});

describe("kinds", () => {
  it("knows every server kind and gives unknown ones a safe default", () => {
    expect(kindOf({ kind: "quiz.match_won" }).group).toBe("money");
    expect(kindOf({ kind: "quiz.invite_joined" }).art).toBe("invite");
    expect(kindOf({ kind: "quiz.something_new" }).action).toBe("Open");
  });

  it("only follows paths inside the app", () => {
    expect(safeRoute("/wallet")).toBe("/wallet");
    expect(safeRoute("//evil.com")).toBeNull();
    expect(safeRoute("https://evil.com")).toBeNull();
    expect(safeRoute("javascript:alert(1)")).toBeNull();
    expect(safeRoute(null)).toBeNull();
  });
});
