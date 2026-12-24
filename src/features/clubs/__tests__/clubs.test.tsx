import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { MyClub } from "@/lib/api/clubs";
import ClubStrip from "../ClubStrip";
import ClubSheet from "../ClubSheet";
import { aimOf, amountFor, clubReached } from "../ClubAim";
import Poster from "@/features/lobby/Poster";

const LADDER = [
  { id: "insider", name: "Insider", at: 1000 },
  { id: "elite", name: "Elite", at: 5000 },
  { id: "royal", name: "Royal", at: 10000 },
  { id: "icon", name: "Icon", at: 50000 },
] as MyClub["ladder"];
const club = (over: Partial<MyClub>): MyClub => ({ club: null, balance: 0, grace: null, next: { id: "insider", at: 1000, need: 1000 }, ladder: LADDER, graceDays: 3, ...over });
const inTwoDays = () => new Date(Date.now() + 2 * 86_400_000 - 60_000).toISOString();

describe("the lobby strip", () => {
  it("shows how far the next club is", () => {
    render(<ClubStrip me={club({ balance: 3800, club: "insider", next: { id: "elite", at: 5000, need: 1200 } })} onOpen={() => {}} />);
    expect(screen.getByText("Insider club")).toBeInTheDocument();
    expect(screen.getByText(/1,200 more for Elite/)).toBeInTheDocument();
  });

  it("warns, in days, while a club is being kept", () => {
    render(<ClubStrip me={club({ balance: 4200, club: "elite", grace: { until: inTwoDays(), need: 800 } })} onOpen={() => {}} />);
    expect(screen.getByText("2 days to keep it. 800 MP to go")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Morgan clubs" })).toHaveClass("grace");
  });
});

describe("the club sheet", () => {
  it("says where you stand on every club and offers the next one", () => {
    const topUp = vi.fn();
    render(<ClubSheet me={club({ balance: 5600, club: "elite", next: { id: "royal", at: 10000, need: 4400 } })} name="Bola" onTopUp={topUp} onClose={() => {}} />);
    expect(screen.getByText("Yours")).toBeInTheDocument();
    expect(screen.getByText("You are here")).toBeInTheDocument();
    expect(screen.getByText("4,400 MP to go")).toBeInTheDocument();
    expect(screen.getByText(/never your questions, scores or prizes/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reach Royal" }));
    expect(topUp).toHaveBeenCalledWith("royal");
  });

  it("during a grace, the button keeps the club", () => {
    const topUp = vi.fn();
    render(<ClubSheet me={club({ balance: 900, club: "insider", grace: { until: inTwoDays(), need: 100 } })} name="Bola" onTopUp={topUp} onClose={() => {}} />);
    expect(screen.getByText("2 days left")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Keep Insider" }));
    expect(topUp).toHaveBeenCalledWith("insider");
  });

  it("only lists perks that are live", () => {
    render(<ClubSheet me={club({ balance: 0 })} name="Bola" onTopUp={() => {}} onClose={() => {}} />);
    expect(screen.queryByText(/tournament|ringtone|frame|Morgan card|tables/i)).toBeNull();
  });
});

describe("buying towards a club", () => {
  const me = club({ balance: 4300, club: "insider", next: { id: "elite", at: 5000, need: 700 } });
  it("buys exactly what's missing, never under the least you can buy", () => {
    expect(amountFor(me, "elite")).toBe(700);
    expect(amountFor(club({ balance: 4980, club: "insider" }), "elite")).toBe(100);
  });
  it("aims at the club being kept first, else the next one", () => {
    expect(aimOf(me)).toBe("elite");
    expect(aimOf(club({ club: "elite", balance: 4000, grace: { until: inTwoDays(), need: 1000 } }))).toBe("elite");
    expect(aimOf(me, "royal")).toBe("royal");
    expect(aimOf(club({ club: "icon", balance: 60000, next: null }))).toBeNull();
  });
  it("knows which club a total reaches", () => {
    expect(clubReached(me, 5000)).toBe("elite");
    expect(clubReached(me, 4999)).toBeNull();
  });
});

describe("a player's card", () => {
  it("wears their club: pin and tag for Elite, crown for Royal", () => {
    const { container, rerender } = render(<Poster name="Ada" label="Ada" club="elite" onChallenge={() => {}}>x</Poster>);
    expect(container.querySelector(".cl-crest.pin")).not.toBeNull();
    expect(screen.getByText("Elite")).toBeInTheDocument();
    rerender(<Poster name="Ada" label="Ada" club="royal" onChallenge={() => {}}>x</Poster>);
    expect(container.querySelector(".cl-crest.crown")).not.toBeNull();
    rerender(<Poster name="Ada" label="Ada" onChallenge={() => {}}>x</Poster>);
    expect(container.querySelector(".cl-crest")).toBeNull();
  });
});
