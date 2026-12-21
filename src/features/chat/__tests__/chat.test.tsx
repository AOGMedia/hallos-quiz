import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Chat from "@/pages/Chat";

const ME = 48;
type Handler = (data?: unknown) => void;
const io = vi.hoisted(() => ({ on: {} as Record<string, Set<Handler>>, emit: vi.fn(), connection: new Set<(c: boolean) => void>() }));
const api = vi.hoisted(() => ({ getConversations: vi.fn(), getMessages: vi.fn(), sendMessageRest: vi.fn(), markConversationRead: vi.fn() }));

vi.mock("@/lib/api/chat", () => api);
vi.mock("@/lib/auth/currentUser", () => ({ getMyUserId: () => 48 }));
vi.mock("@/features/face-off/sounds", () => ({ sounds: { hop: vi.fn() } }));
vi.mock("@/lib/socket/socket", () => ({
  getSocket: () => ({
    emit: io.emit,
    on: (e: string, f: Handler) => (io.on[e] ??= new Set()).add(f),
    off: (e: string, f: Handler) => io.on[e]?.delete(f),
  }),
  onConnectionChange: (f: (c: boolean) => void) => { io.connection.add(f); return () => io.connection.delete(f); },
}));

const fire = (event: string, data: unknown) => act(() => io.on[event]?.forEach((f) => f(data)));
const msg = (id: string, senderId: number, body: string, minsAgo = 5) =>
  ({ id, senderId, body, createdAt: new Date(Date.now() - minsAgo * 60_000).toISOString(), readAt: null });
const chats = [
  { id: "c1", otherUser: { userId: 7, nickname: "Halima", avatarUrl: null }, lastMessagePreview: "Rematch?", lastMessageAt: new Date().toISOString(), unreadCount: 2 },
  { id: "c2", otherUser: { userId: 8, nickname: "Tobi", avatarUrl: null }, lastMessagePreview: null, lastMessageAt: null, unreadCount: 0 },
];

let client: QueryClient;
const open = (state?: object) => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[{ pathname: "/chat", state }]}><Chat /></MemoryRouter>
    </QueryClientProvider>
  );
};
const type = (label: string, text: string) => {
  fireEvent.change(screen.getByLabelText(label), { target: { value: text } });
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
};

beforeEach(() => {
  io.on = {};
  io.emit.mockReset();
  Object.values(api).forEach((f) => f.mockReset());
  api.getConversations.mockResolvedValue({ conversations: chats, total: 2, page: 1, totalPages: 1 });
  api.getMessages.mockResolvedValue({ messages: [msg("m2", 7, "Rematch?", 2), msg("m1", ME, "Good game")], page: 1, totalPages: 1 });
  api.markConversationRead.mockResolvedValue({ success: true });
});

describe("chat", () => {
  it("opens a chat from the list, marks it read, and goes back", async () => {
    open();
    fireEvent.click(await screen.findByRole("button", { name: /Halima/ }));
    expect(await screen.findByText("Good game")).toBeInTheDocument();
    await waitFor(() => expect(api.markConversationRead).toHaveBeenCalledWith("c1"));
    fireEvent.click(screen.getByRole("button", { name: "Back to all chats" }));
    expect(await screen.findByRole("button", { name: /Tobi/ })).toBeInTheDocument();
  });

  it("opened straight from a match, it still finds who you're talking to", async () => {
    open({ openConversationId: "c1" });
    expect(await screen.findByRole("heading", { name: "Halima" })).toBeInTheDocument();
  });

  it("a sent message shows once, even after the history comes back with it", async () => {
    open({ openConversationId: "c1" });
    await screen.findByText("Good game");
    type("Message Halima", "You are on");
    expect(io.emit).toHaveBeenCalledWith("send_chat_message", { conversationId: "c1", body: "You are on" });
    expect(screen.getByText("Sending")).toBeInTheDocument();
    fire("chat_message_sent", { conversationId: "c1", messageId: "m3", createdAt: new Date().toISOString() });
    expect(screen.queryByText("Sending")).toBeNull();
    api.getMessages.mockResolvedValue({ messages: [msg("m3", ME, "You are on", 0), msg("m2", 7, "Rematch?", 2)], page: 1, totalPages: 1 });
    await act(() => client.invalidateQueries({ queryKey: ["chat", "messages"] }));
    expect(screen.getAllByText("You are on")).toHaveLength(1);
    expect(screen.getByText("Good game")).toBeInTheDocument(); // pushed off the newest page, still on screen
  });

  it("a refused message says so and can be sent again; other features' errors don't touch it", async () => {
    open({ openConversationId: "c1" });
    await screen.findByText("Good game");
    type("Message Halima", "Hello");
    fire("error", { code: "RATE_LIMIT_EXCEEDED", message: "Too many answer submissions. Please slow down." });
    expect(screen.getByText("Sending")).toBeInTheDocument();
    fire("error", { code: "RATE_LIMIT_EXCEEDED", message: "Too many messages sent. Please slow down." });
    fireEvent.click(screen.getByRole("button", { name: "Didn't send. Try again" }));
    expect(io.emit).toHaveBeenCalledTimes(2);
    expect(screen.getAllByText("Hello")).toHaveLength(1);
  });

  it("offline, it sends over HTTP instead", async () => {
    api.sendMessageRest.mockResolvedValue({ success: true, message: msg("m9", ME, "Still here", 0) });
    open({ openConversationId: "c1" });
    await screen.findByText("Good game");
    act(() => io.connection.forEach((f) => f(false)));
    type("Message Halima", "Still here");
    await waitFor(() => expect(api.sendMessageRest).toHaveBeenCalledWith("c1", "Still here"));
    expect(io.emit).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByText("Sending")).toBeNull());
    expect(screen.getAllByText("Still here")).toHaveLength(1);
  });

  it("messages arriving live appear, but only in their own chat", async () => {
    open({ openConversationId: "c1" });
    await screen.findByText("Good game");
    fire("chat_message", { conversationId: "c1", message: msg("m4", 7, "Ready?", 0) });
    fire("chat_message", { conversationId: "c2", message: msg("m5", 8, "Wrong chat", 0) });
    expect(screen.getByText("Ready?")).toBeInTheDocument();
    expect(screen.queryByText("Wrong chat")).toBeNull();
  });

  it("earlier messages can be read", async () => {
    api.getMessages.mockImplementation(async (_id: string, { page }: { page: number }) =>
      page === 1 ? { messages: [msg("m2", 7, "Rematch?", 2)], page, totalPages: 2 } : { messages: [msg("m0", 7, "First hello", 9000)], page, totalPages: 2 });
    open({ openConversationId: "c1" });
    fireEvent.click(await screen.findByRole("button", { name: "Show earlier messages" }));
    expect(await screen.findByText("First hello")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Show earlier messages" })).toBeNull();
  });

  it("an empty chat offers something to say", async () => {
    api.getMessages.mockResolvedValue({ messages: [], page: 1, totalPages: 1 });
    open({ openConversationId: "c2" });
    fireEvent.click(await screen.findByRole("button", { name: "Good game" }));
    expect(io.emit).toHaveBeenCalledWith("send_chat_message", { conversationId: "c2", body: "Good game" });
  });
});
