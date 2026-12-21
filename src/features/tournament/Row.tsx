import type { CSSProperties, ReactNode } from "react";
import Face from "@/features/face-off/Face";

export interface RowProps {
  /** Null when they sat the round out. */
  place: number | null;
  name: string;
  avatar?: string | null;
  me: boolean;
  note?: ReactNode;
  score: number;
  /** Set when prizes are known: "" for none. */
  prize?: string;
  out?: boolean;
  i: number;
  onOpen?: () => void;
}

/** One player in any standings list. */
const Row = ({ place, name, avatar, me, note, score, prize, out, i, onOpen }: RowProps) => (
  <li className={`tr-row ${me ? "me" : ""} ${out ? "out" : ""}`} style={{ "--i": Math.min(i, 14) } as CSSProperties}>
    <span className="no lb-num">{place ?? ""}</span>
    <span className="f"><Face name={name} avatar={avatar ?? undefined} side="you" lazy /></span>
    <span>
      <b className="nm lb-cut">{me ? "You" : name}</b>
      {note && <small>{note}</small>}
    </span>
    {onOpen && <button type="button" className="see" onClick={onOpen} aria-label={`See ${me ? "your" : `${name}'s`} match`}>Match</button>}
    <span className="en">
      <span className="sc lb-num">{score}</span>
      {prize !== undefined && <span className="mp lb-num">{prize}</span>}
    </span>
  </li>
);

export default Row;
