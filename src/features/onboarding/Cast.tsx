import type { CSSProperties } from "react";
import { avatars } from "@/data/gameData";
import Face from "@/features/face-off/Face";

const strip = (order: number, colour: string) => ({ "--i": order, "--c": colour }) as CSSProperties;

const LINE_UP = [
  { pic: 2, colour: "#7c3aed" },
  { pic: 3, colour: "#ffc53d" },
  { pic: 5, colour: "#2f6bff" },
  { pic: 0, colour: "#1fbf6b" },
  { pic: 1, colour: "#b794ff" },
  { pic: 4, colour: "#ff8c42" },
];

/** The quiz's characters, side by side. Three of them on phones. */
export const Cast = () => (
  <ul className="ob-cast six" aria-hidden="true">
    {LINE_UP.map(({ pic, colour }, i) => (
      <li key={pic} style={strip(i, colour)}><img src={avatars[pic]} alt="" decoding="async" /></li>
    ))}
  </ul>
);

const AROUND_YOU = [
  { pic: 3, colour: "#1fbf6b" },
  { pic: 0, colour: "#ffc53d" },
  null,
  { pic: 5, colour: "#ff8c42" },
  { pic: 2, colour: "#2f6bff" },
];

/** The same line-up with the new player at its centre. */
export const CastWithYou = ({ name, avatar }: { name: string; avatar: string }) => (
  <ul className="ob-cast five" aria-hidden="true">
    {AROUND_YOU.map((other, i) => (
      <li key={i} className={other ? "" : "me"} style={strip(Math.abs(i - 2), other?.colour ?? "#fff")}>
        {other ? <img src={avatars[other.pic]} alt="" decoding="async" /> : <Face name={name} avatar={avatar} side="you" />}
      </li>
    ))}
  </ul>
);

/** Stands in for someone who hasn't made their player yet. */
export const Nobody = () => (
  <svg className="ob-nobody" viewBox="0 0 120 120" aria-hidden="true">
    <path d="M60 14c17 0 27 12 27 29S76 76 60 76 33 60 33 43s10-29 27-29zM8 124c3-28 24-40 52-40s49 12 52 40z" fill="#b794ff" />
  </svg>
);
