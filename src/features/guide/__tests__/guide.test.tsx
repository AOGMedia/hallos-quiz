import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import Guide from "@/pages/Guide";
import { PRACTICE } from "../content";

vi.mock("@/features/face-off/sounds", () => ({ sounds: { right: vi.fn(), wrong: vi.fn() } }));

const show = () => render(<MemoryRouter><Guide /></MemoryRouter>);
const option = (i: number, pick: number) => screen.getByRole("button", { name: PRACTICE[i].options[pick] });
afterEach(() => vi.restoreAllMocks());

describe("the guide", () => {
  it("states the money rules as they are: nothing taken from the pot, 10% on withdrawing", () => {
    show();
    expect(screen.getByText(/with nothing taken off/)).toBeInTheDocument();
    expect(screen.queryByText(/commission/i)).toBeNull();
    expect(screen.getByText("1,000 MP")).toBeInTheDocument();
    expect(screen.getByText("Fee when you withdraw")).toBeInTheDocument();
  });

  it("a right answer scores more when it's fast, and a wrong one nothing", () => {
    let now = 1000;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    show();
    fireEvent.click(option(0, PRACTICE[0].right));
    expect(screen.getByText("+8")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Try another" }));
    now += 6200;
    fireEvent.click(option(1, PRACTICE[1].right));
    expect(screen.getByText("+5")).toBeInTheDocument();
    expect(screen.getByText(/6.2 seconds was too slow/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Try another" }));
    fireEvent.click(option(2, 1));
    expect(screen.getByText("It was Nairobi. Wrong answers never take points away")).toBeInTheDocument();
  });

  it("leads with what's new, described only as it works today", () => {
    show();
    expect(screen.getByRole("button", { name: "What's new" })).toBeInTheDocument();
    expect(screen.getByText("The bell now tells you what you missed")).toBeInTheDocument();
    expect(screen.getByText(/never during a game/)).toBeInTheDocument();
    expect(screen.getByText("Games against AI players never send notifications.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Notification settings" })).toBeInTheDocument();
  });

  it("explains each kind of tournament", () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "Battle Royale" }));
    expect(screen.getByText(/lowest scorers drop out/)).toBeInTheDocument();
  });
});
