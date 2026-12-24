import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import Face, { type Player } from "@/features/face-off/Face";
import { Crest } from "@/features/clubs/art";
import { clubById, isCrowned, type ClubId } from "@/features/clubs/model";
import "@/features/clubs/clubs.css";
import "./lobby.css";

interface ChallengeSheetProps {
  /** What this window is, for screen readers. */
  label: string;
  me?: Player;
  opponent: Player;
  /** Shown in place of the opponent's face, when we don't know who it will be. */
  opponentPicture?: ReactNode;
  /** A short label over the two of them. */
  badge?: ReactNode;
  /** Shows the X and lets Escape close it. Leave out while it must stay open. */
  onClose?: () => void;
  /** Morgan clubs of the two of them, if known. */
  meClub?: ClubId | null;
  opponentClub?: ClubId | null;
  /** Also close on a tap outside. */
  closeOutside?: boolean;
  children: ReactNode;
}

/** The frame around every step of a challenge: you and them at the top, the step below. */
/** A name plate with the club's tag or gold, and its pin. */
const Plate = ({ name, club }: { name: string; club?: ClubId | null }) => (
  <div className="lb-plate" data-club={club ?? undefined}>
    <h2 className="lb-cut">{name}</h2>
    {club && !isCrowned(club) && <><p><span className="cl-tag">{clubById(club).name}</span></p><Crest club={club} at="plate" /></>}
  </div>
);

const ChallengeSheet = ({ label, me, opponent, opponentPicture, badge, meClub, opponentClub, onClose, closeOutside, children }: ChallengeSheetProps) => {
  const card = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    card.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close.current?.();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  return (
    <div className="lb lb-sheet" onClick={(e) => closeOutside && e.target === e.currentTarget && onClose?.()}>
      <div ref={card} className="lb-card" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
        <div className="lb-duo">
          {onClose && (
            <button className="lb-icon" onClick={onClose} aria-label="Close">
              <X className="w-5 h-5" />
            </button>
          )}
          <div className="lb-half l">
            <Face name={me?.name || "You"} avatar={me?.avatar} side="you" />
            {isCrowned(meClub) && <Crest club={meClub} at="duo" />}
            <Plate name="You" club={meClub} />
          </div>
          <div className={`lb-half r${opponentPicture ? " empty" : ""}`}>
            {opponentPicture ?? <Face name={opponent.name} avatar={opponent.avatar} side="opp" />}
            {!opponentPicture && isCrowned(opponentClub) && <Crest club={opponentClub} at="duo" />}
            <Plate name={opponent.name} club={opponentPicture ? null : opponentClub} />
          </div>
          {badge && <span className="lb-badge">{badge}</span>}
        </div>
        <div className="lb-body">{children}</div>
      </div>
    </div>
  );
};

export default ChallengeSheet;
