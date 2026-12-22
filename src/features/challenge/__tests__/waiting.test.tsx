import { act, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import ChallengeStatusModal from "@/components/modals/ChallengeStatusModal";

vi.mock("@/lib/soundEngine", () => ({ soundEngine: { play: vi.fn(), tone: vi.fn(), startBellLoop: vi.fn(), stopBellLoop: vi.fn() } }));
afterEach(() => vi.useRealTimers());

const base = { player: { name: "Bola", avatar: "" }, challenger: { name: "Ada", avatar: "" }, categories: ["Science"], onClose: () => {} };

it("Resend after time ran out waits a full minute again, instead of timing out at once", () => {
  vi.useFakeTimers();
  const onTimeout = vi.fn();
  const { rerender } = render(<ChallengeStatusModal {...base} type="waiting" onTimeout={onTimeout} />);
  act(() => { vi.advanceTimersByTime(61_000); });
  expect(onTimeout).toHaveBeenCalledTimes(1);

  rerender(<ChallengeStatusModal {...base} type="timeout" onTimeout={onTimeout} />);
  rerender(<ChallengeStatusModal {...base} type="waiting" onTimeout={onTimeout} />);
  act(() => { vi.advanceTimersByTime(30_000); });
  expect(onTimeout).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("timer").getAttribute("aria-label")).toBe("29 seconds left");
});

it("says whether the other player has seen the challenge", () => {
  const { rerender } = render(<ChallengeStatusModal {...base} type="waiting" />);
  expect(screen.getByText("Sent. Bola hasn't opened it yet.")).toBeTruthy();
  rerender(<ChallengeStatusModal {...base} type="waiting" seen />);
  expect(screen.getByText("Bola has seen your challenge.")).toBeTruthy();
});
