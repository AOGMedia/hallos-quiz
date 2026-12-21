import type { CSSProperties } from "react";
import { FORMAT_LABELS, type MyTournamentParticipation, type Tournament } from "@/lib/api/tournament";
import { KindArt } from "./art";
import { Seats, TimeLeft } from "./bits";
import { feeText, isClosed, isFull, ordinal, players, poolText, stillNeeded } from "./facts";

interface TicketProps {
  t: Tournament;
  /** Your entry, if you're in it. */
  mine?: MyTournamentParticipation;
  joined: boolean;
  /** Its place in the list, for the way it arrives. */
  i: number;
  onOpen: () => void;
}

/** One tournament in the list. The whole ticket opens it. */
const Ticket = ({ t, mine, joined, i, onOpen }: TicketProps) => {
  const open = t.status === "open";
  const done = t.status === "completed";
  const needs = open ? stillNeeded(t) : 0;
  const note = joined
    ? <span className="in">{done && mine?.placement ? `You came ${ordinal(mine.placement)}` : done ? "You played" : "You're in"}</span>
    : !open ? null
    : isFull(t) ? <span>Full</span>
    : isClosed(t) ? <span>Joining closed</span>
    : needs > 0 ? <span className="needs">{needs} more needed</span>
    : null;

  return (
    <button type="button" className="tr-ticket" style={{ "--i": Math.min(i, 12) } as CSSProperties} onClick={onOpen}>
      <KindArt kind={t.format} />
      <span className="t">
        <span className="nm">{t.name}</span>
        <span className="c">{[FORMAT_LABELS[t.format], t.categoryName].filter(Boolean).join(", ")}</span>
        <span className="v">
          <span>{done ? "Paid out" : "Pool"}<b className="lb-num gold">{poolText(t.prizePool, t.entryFee)}</b></span>
          <span>Entry<b className="lb-num">{feeText(t.entryFee)}</b></span>
          {open && <span>Starts in<TimeLeft to={t.startTime} /></span>}
        </span>
        {open && <Seats t={t} />}
        <span className="s">
          {t.status === "in_progress"
            ? <span className="tr-live">Being played now</span>
            : <span>{t.maxParticipants && open ? `${t.currentParticipants} of ${players(t.maxParticipants)}` : players(t.currentParticipants)}</span>}
          {note}
        </span>
      </span>
    </button>
  );
};

export default Ticket;
