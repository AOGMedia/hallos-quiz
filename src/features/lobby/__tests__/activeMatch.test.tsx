import type { ReactNode } from "react";
import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useActiveMatch } from "@/hooks/useChallenge";

const ask = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/lobby", () => ({ getActiveMatch: ask }));

const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
const seconds = (n: number) => act(() => vi.advanceTimersByTimeAsync(n * 1000));

beforeEach(() => {
  vi.useFakeTimers();
  ask.mockReset();
});
afterEach(() => vi.useRealTimers());

it("keeps asking past an older game, and stops at the one being waited for", async () => {
  ask.mockResolvedValue({ match: { matchId: "old" } });
  const { result } = renderHook(() => useActiveMatch({ enabled: true, waitingFor: "mine" }), { wrapper });
  await seconds(7);
  expect(ask).toHaveBeenCalledTimes(3);

  ask.mockResolvedValue({ match: { matchId: "mine" } });
  await seconds(3);
  expect(result.current.data?.match?.matchId).toBe("mine");
  await seconds(9);
  expect(ask).toHaveBeenCalledTimes(4);
});

it("asks nothing when nobody is waiting", async () => {
  renderHook(() => useActiveMatch({ enabled: false, waitingFor: null }), { wrapper });
  await seconds(9);
  expect(ask).not.toHaveBeenCalled();
});
