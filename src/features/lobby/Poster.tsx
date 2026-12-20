import type { ReactNode } from "react";
import { MessageCircle } from "lucide-react";
import Face from "@/features/face-off/Face";

interface PosterProps {
  name: string;
  avatar?: string;
  /** Read out for the whole card. */
  label: string;
  ai?: boolean;
  badge?: ReactNode;
  children: ReactNode;
  onChallenge: () => void;
  /** The mouse is over this player (never called by touch). */
  onPeek?: () => void;
  onMessage?: () => void;
}

/** One player in the lobby. People and AI players share it, so they always match. */
const Poster = ({ name, avatar, label, ai, badge, children, onChallenge, onPeek, onMessage }: PosterProps) => (
  <article
    className={`lb-poster ${ai ? "ai" : ""}`}
    aria-label={label}
    onPointerEnter={(e) => e.pointerType === "mouse" && onPeek?.()}
  >
    <div className="pic">
      <Face name={name} avatar={avatar} side={ai ? "opp" : "you"} lazy />
    </div>
    <div className="info">
      <h3 className="lb-cut">{name}</h3>
      {badge}
      {children}
    </div>
    <div className="row">
      <button className="lb-go" onClick={onChallenge} aria-label={`Challenge ${name}`}>Challenge</button>
      {onMessage && (
        <button className="lb-msg" onClick={onMessage} aria-label={`Message ${name}`}>
          <MessageCircle className="w-5 h-5" />
        </button>
      )}
    </div>
  </article>
);

export default Poster;
