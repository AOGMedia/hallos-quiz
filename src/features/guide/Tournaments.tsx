import { useState, type ReactNode } from "react";
import { FORMATS, type FormatId } from "./content";

const DIM = "#33407f";
const PICTURES: Record<FormatId, ReactNode> = {
  classic: (
    <><path d="M50 120h50V66H50zM170 120h50V48h-50z" fill={DIM} /><path d="M110 120h50V12h-50z" fill="#7c3aed" /></>
  ),
  speed: (
    <><path d="M20 30h150M20 100h110" stroke={DIM} strokeWidth="20" /><path d="M20 65h250" stroke="#ff8c42" strokeWidth="20" /></>
  ),
  knockout: (
    <>
      <path d="M30 48h60M30 82h60M90 82v34M30 116h60M90 99h70V65" fill="none" stroke={DIM} strokeWidth="8" />
      <path d="M30 14h60v34M90 31h70v34h60" fill="none" stroke="#7c3aed" strokeWidth="8" />
      <circle cx="240" cy="65" r="22" fill="#ffc53d" />
    </>
  ),
  royale: (
    <>
      {[40, 80].flatMap((x) => [26, 65, 104].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="14" fill={DIM} />))}
      <g fill="#7c3aed"><circle cx="146" cy="45" r="16" /><circle cx="146" cy="87" r="16" /><circle cx="186" cy="66" r="16" /></g>
      <circle cx="252" cy="66" r="28" fill="#ffc53d" />
    </>
  ),
};

/** The four kinds, one at a time, and how the prize pool is shared. */
const Tournaments = () => {
  const [open, setOpen] = useState<FormatId>("knockout");
  const format = FORMATS.find((f) => f.id === open)!;
  return (
    <>
      <div className="lb-chips" role="group" aria-label="Tournament kinds">
        {FORMATS.map((f) => (
          <button key={f.id} className="lb-chip" aria-pressed={open === f.id} onClick={() => setOpen(f.id)}>{f.name}</button>
        ))}
      </div>
      <div className="gd-fmt">
        <div aria-live="polite">
          <svg className="pic" viewBox="0 0 300 130" aria-hidden="true">{PICTURES[open]}</svg>
          <h3>{format.name}</h3>
          <p>{format.text}</p>
        </div>
        <div>
          <h3>How the pool is usually shared</h3>
          <div className="gd-prizes">
            <div className="p2"><b className="lb-num">30%</b>2nd</div>
            <div className="p1"><b className="lb-num">60%</b>1st</div>
            <div className="p3"><b className="lb-num">10%</b>3rd</div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Tournaments;
