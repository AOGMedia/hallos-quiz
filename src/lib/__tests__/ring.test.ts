import { afterEach, describe, expect, it, vi } from "vitest";
import { soundEngine } from "../soundEngine";

const buzz = vi.fn();
Object.defineProperty(navigator, "vibrate", { value: buzz, configurable: true });

afterEach(() => {
  soundEngine.stopRing();
  localStorage.clear();
  buzz.mockReset();
  vi.useRealTimers();
});

describe("the challenge ring", () => {
  it("stays silent when sound is off", () => {
    soundEngine.muted = true;
    soundEngine.startRing();
    expect(buzz).not.toHaveBeenCalled();
  });

  it("buzzes each round, stops by itself, and never throws without sound", () => {
    vi.useFakeTimers();
    expect(() => soundEngine.startRing(5000)).not.toThrow();
    expect(buzz).toHaveBeenCalledWith([180, 80, 180]);
    vi.advanceTimersByTime(2400);
    expect(buzz).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(2700);
    const after = buzz.mock.calls.length;
    vi.advanceTimersByTime(10_000);
    expect(buzz.mock.calls.length).toBe(after);
    expect(buzz).toHaveBeenLastCalledWith(0);
  });
});
