import { useState } from "react";
import "./face.css";

export interface Player {
  name: string;
  avatar?: string;
}

/** A player's picture, filling whatever frame it's in; their initial if it can't load. */
const Face = ({ name, avatar, side, lazy }: Player & { side: "you" | "opp"; lazy?: boolean }) => {
  const [failed, setFailed] = useState<string>();
  return avatar && failed !== avatar ? (
    <img className={`fo-face fo-${side}-bg`} src={avatar} alt="" decoding="async" loading={lazy ? "lazy" : undefined} onError={() => setFailed(avatar)} />
  ) : (
    <span className={`fo-initial fo-${side}-bg`} aria-hidden="true">{name.trim().charAt(0).toUpperCase() || "?"}</span>
  );
};

/** The faint stage lights behind every screen of the game. */
export const Beams = () => (
  <svg className="fo-beams" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <path d="M6 0 36 100 18 100Z" fill="#78aaff" opacity=".05" />
    <path d="M94 0 64 100 82 100Z" fill="#78aaff" opacity=".05" />
  </svg>
);

export default Face;
