import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import type { Tournament } from "@/lib/api/tournament";
import { stillNeeded, timeLeft } from "./facts";

/** Counts down by itself, once a second, without redrawing anything around it. */
export const TimeLeft = ({ to, over = "Now" }: { to: string; over?: string }) => {
  const [text, setText] = useState(() => timeLeft(+new Date(to) - Date.now()));
  useEffect(() => {
    const tick = () => setText(timeLeft(+new Date(to) - Date.now()));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [to]);
  return <b className="lb-num">{text ?? over}</b>;
};

/** How full it is, with a mark where it has enough to go ahead. */
export const Seats = ({ t }: { t: Pick<Tournament, "currentParticipants" | "maxParticipants" | "minParticipants"> }) => {
  const min = t.minParticipants ?? 0;
  const top = t.maxParticipants || Math.max(t.currentParticipants, min, 1);
  const short = stillNeeded(t) > 0;
  return (
    <span className={`tr-seats ${short ? "short" : ""}`} aria-hidden="true">
      <i style={{ width: `${Math.min(100, (t.currentParticipants / top) * 100)}%` }} />
      {short && <u style={{ left: `${Math.min(100, (min / top) * 100)}%` }} />}
    </span>
  );
};

export const Back = ({ onClick, children = "All tournaments" }: { onClick: () => void; children?: ReactNode }) => (
  <button type="button" className="tr-back" onClick={onClick}><ArrowLeft className="w-5 h-5" aria-hidden="true" />{children}</button>
);

export const Oops = ({ children }: { children: ReactNode }) => <p className="lb-oops tr-oops" role="alert">{children}</p>;
