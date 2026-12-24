import type { ReactNode } from "react";
import { MessageCircle } from "lucide-react";
import Face from "@/features/face-off/Face";
import { Crest } from "@/features/clubs/art";
import { clubById, isCrowned, type ClubId } from "@/features/clubs/model";
import "@/features/clubs/clubs.css";

interface PosterProps {
  name: string;
  avatar?: string;
  /** Read out for the whole card. */
  label: string;
  ai?: boolean;
  /** Their Morgan club, if any: shown on the picture and by the name. */
  club?: ClubId | null;
  badge?: ReactNode;
  children: ReactNode;
  onChallenge: () => void;
  /** The mouse is over this player (never called by touch). */
  onPeek?: () => void;
  onMessage?: () => void;
}

/** One player in the lobby. People and AI players share it, so they always match. */
const Poster = ({ name, avatar, label, ai, club, badge, children, onChallenge, onPeek, onMessage }: PosterProps) => (
  <article
    className={`lb-poster ${ai ? "ai" : ""}`}
    data-club={club ?? undefined}
    aria-label={label}
    onPointerEnter={(e) => e.pointerType === "mouse" && onPeek?.()}
  >
    <div className="pic" data-club={club ?? undefined}>
      <Face name={name} avatar={avatar} side={ai ? "opp" : "you"} lazy />
      <Crest club={club} at="poster" />
    </div>
    <div className="info">
      <h3 className="lb-cut cl-name" data-club={club ?? undefined}>{name}</h3>
      {club && <span className="cl-tag" data-club={club}>{clubById(club).name}{isCrowned(club) ? " club" : ""}</span>}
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
