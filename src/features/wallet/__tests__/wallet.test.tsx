import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ChutaWallet from "@/pages/ChutaWallet";
import { useChutaWalletStore } from "@/store/chutaWalletStore";
import { byDay, costInNaira, payout } from "../money";

const api = vi.hoisted(() => ({
  fetchChutaBalance: vi.fn(), fetchChutaTransactions: vi.fn(), purchaseChuta: vi.fn(), withdrawChuta: vi.fn(), getWalletBalance: vi.fn(),
}));
vi.mock("@/lib/api/chutaWallet", () => api);
vi.mock("@/features/face-off/sounds", () => ({ sounds: { hop: vi.fn(), win: vi.fn() } }));
// Clubs load on their own; these tests are about money, so nobody is in one.
vi.mock("@/lib/api/clubs", () => ({ getMyClub: vi.fn().mockRejectedValue(new Error("off")), getClubsOf: vi.fn().mockResolvedValue({}) }));

// Money comes back from the server as text ("357.00").
const tx = (id: string, type: string, amount: string, balanceAfter: string) =>
  ({ id, type, amount, balanceAfter, createdAt: new Date().toISOString() });
const PAGE = { success: true, totalCount: 3, page: 1, totalPages: 1, transactions: [
  tx("3", "purchase", "357.00", "1300.00"), tx("2", "match_wager", "-100.00", "943.00"), tx("1", "match_win", "200.00", "1043.00"),
] };

const setup = async ({ balance = 1300, naira = 12400 } = {}) => {
  api.fetchChutaBalance.mockResolvedValue({ success: true, balance });
  api.getWalletBalance.mockImplementation(async (c: string) => ({ success: true, balance: { availableBalance: (c === "NGN" ? naira : 0).toFixed(2) } }));
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter><ChutaWallet /></MemoryRouter></QueryClientProvider>
  );
  await screen.findByText(`Worth ₦${(balance * 14).toLocaleString("en")}`);
};
const button = (name: string | RegExp) => screen.getByRole("button", { name });

beforeEach(() => {
  Object.values(api).forEach((f) => f.mockReset());
  api.fetchChutaTransactions.mockResolvedValue(PAGE);
  useChutaWalletStore.setState({ balance: 0 });
});

describe("Morgan Wallet", () => {
  it("bought MP counts as MP in, with a plus", async () => {
    await setup();
    const row = (await screen.findByText("Bought MP")).closest("li")!;
    expect(row).toHaveClass("up");
    expect(within(row).getByText("+357")).toBeInTheDocument();
    expect(screen.getByText("+557")).toBeInTheDocument();
    expect(screen.getByText("From your latest 3 transactions")).toBeInTheDocument();
  });

  it("buying sends the same naira amount as before, and shows what the server gave", async () => {
    api.purchaseChuta.mockResolvedValue({ success: true, chutaAmount: 714, newBalance: 2014 });
    await setup();
    fireEvent.click(button("Buy MP"));
    fireEvent.click(button(/^714/));
    await screen.findByText("₦12,400");
    expect(screen.queryByText("$0.00")).toBeNull();
    fireEvent.click(button("Pay ₦9,996"));
    expect(await screen.findByRole("dialog", { name: "+714 MP" })).toBeInTheDocument();
    expect(api.purchaseChuta).toHaveBeenCalledTimes(1);
    expect(api.purchaseChuta.mock.calls[0][0]).toEqual({ amount: 9996, currency: "NGN" });
  });

  it("says how much you're short, and won't pay", async () => {
    await setup({ naira: 1000 });
    fireEvent.click(button("Buy MP"));
    fireEvent.click(button(/^100/));
    expect(await screen.findByText("You are ₦400 short. Top up your Hallos wallet first")).toBeInTheDocument();
    expect(button("Pay ₦1,400")).toBeDisabled();
  });

  it("can't be paid twice or closed while the money is moving, and shows a refusal", async () => {
    let refuse!: (e: Error) => void;
    api.purchaseChuta.mockReturnValue(new Promise((_, no) => { refuse = no; }));
    await setup();
    fireEvent.click(button("Buy MP"));
    fireEvent.click(button(/^100/));
    fireEvent.click(button("Pay ₦1,400"));
    const paying = await screen.findByRole("button", { name: "Paying..." });
    fireEvent.click(paying);
    fireEvent.submit(paying.closest("form")!);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(api.purchaseChuta).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    refuse(new Error("Insufficient balance"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Insufficient balance");
    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("withdrawing shows the fee and sends the amount and currency", async () => {
    api.withdrawChuta.mockResolvedValue({ success: true, amount: 11.7, currency: "USD", feeAmount: 130, newBalance: 0 });
    await setup();
    fireEvent.click(button("Withdraw"));
    const amount = screen.getByLabelText("How much?");
    fireEvent.change(amount, { target: { value: "999" } });
    expect(screen.getByText("The least you can withdraw is 1,000 MP")).toBeInTheDocument();
    fireEvent.change(amount, { target: { value: "1301" } });
    expect(screen.getByText("That is more than you have (1,300 MP)")).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "All" }));
    expect(screen.getByText("₦16,380")).toBeInTheDocument();
    fireEvent.click(button("US dollars"));
    expect(screen.getByText("-130 MP")).toBeInTheDocument();
    expect(screen.getByText("$11.70")).toBeInTheDocument();
    fireEvent.click(button("Withdraw 1,300 MP"));
    expect(await screen.findByRole("dialog", { name: "$11.70" })).toBeInTheDocument();
    expect(api.withdrawChuta.mock.calls[0][0]).toEqual({ chutaAmount: 1300, currency: "USD" });
  });

  it("under 1,000 MP you see how far there is to go", async () => {
    await setup({ balance: 340 });
    fireEvent.click(button("Withdraw"));
    expect(screen.getByText("You have 340 MP. 660 to go.")).toBeInTheDocument();
  });

  it("older history can be reached", async () => {
    api.fetchChutaTransactions.mockImplementation(async ({ page }: { page: number }) =>
      page === 1 ? { ...PAGE, totalPages: 2 } : { ...PAGE, page: 2, totalPages: 2, transactions: [PAGE.transactions[2], tx("0", "initial_bonus", "100.00", "100.00")] });
    await setup();
    fireEvent.click(await screen.findByRole("button", { name: "Show more" }));
    expect(await screen.findByText("Welcome bonus")).toBeInTheDocument();
    expect(screen.getAllByText("Won a match")).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
  });
});

describe("the sums", () => {
  it("match the server's", () => {
    expect([100, 357, 714, 1785, 3571].map(costInNaira)).toEqual([1400, 4998, 9996, 24990, 49994]);
    expect(payout(1005, "NGN")).toEqual({ fee: 100, amount: 9.05 * 1400 });
  });
  it("split by day", () => {
    const at = (iso: string) => ({ ...tx(iso, "purchase", "1", "1"), createdAt: iso }) as never;
    const days = byDay([at("2026-12-21T10:00:00"), at("2026-12-20T23:59:00"), at("2025-12-20T09:00:00")], new Date("2026-12-21T12:00:00"));
    expect(days.map((d) => d.day)).toEqual(["Today", "Yesterday", "20 Dec 2025"]);
  });
});
