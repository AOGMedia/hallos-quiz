import type { NoteArtId } from "./kinds";
import { ClubMark } from "@/features/clubs/art";
import { Flame } from "@/features/climb/art";

/** Small drawings in the game's own colours, one per kind of notification. */

const Coin = () => (
  <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
    <circle cx="20" cy="22" r="16" fill="#e0a420" /><circle cx="20" cy="19" r="16" fill="#ffc53d" />
    <text x="20" y="24" textAnchor="middle" fontFamily="Outfit, sans-serif" fontWeight="800" fontSize="13" fill="#2a1d00">MP</text>
  </svg>
);

const Cup = () => (
  <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
    <path d="M10 6h20v8a10 10 0 0 1-20 0z" fill="#ffc53d" /><path d="M10 9H4a6 6 0 0 0 7 7M30 9h6a6 6 0 0 1-7 7" fill="none" stroke="#ffc53d" strokeWidth="3" />
    <path d="M17 24h6v6h-6z" fill="#e0a420" /><path d="M11 30h18l-2 6H13z" fill="#7c3aed" />
  </svg>
);

/** The face-off's two slanted plates. */
const Plates = ({ dim }: { dim?: boolean }) => (
  <svg width="44" height="40" viewBox="0 0 44 40" aria-hidden="true">
    <path d="M2 6h22l-6 28H2z" fill={dim ? "#3a2a7a" : "#7c3aed"} />
    <path d="M26 6h16v28H20z" fill={dim ? "#7a4a2a" : "#ff8c42"} />
    <text x="22" y="25" textAnchor="middle" fontFamily="Outfit, sans-serif" fontWeight="800" fontSize="11" fill="#fff">VS</text>
  </svg>
);

/** Plates, with a small clock: it ran out. */
const Missed = () => (
  <svg width="44" height="40" viewBox="0 0 44 40" aria-hidden="true">
    <path d="M2 6h22l-6 28H2z" fill="#3a2a7a" /><path d="M26 6h16v28H20z" fill="#7a4a2a" />
    <circle cx="32" cy="28" r="10" fill="#ffc53d" stroke="#0d1533" strokeWidth="3" />
    <path d="M32 22v6l4 3" fill="none" stroke="#2a1d00" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);

/** A ticket with the purple plate: someone came in on your invite. */
const Invite = () => (
  <svg width="44" height="40" viewBox="0 0 44 40" aria-hidden="true">
    <path d="M4 8h36v8a4 4 0 0 0 0 8v8H4v-8a4 4 0 0 0 0-8z" fill="#1a2654" />
    <path d="M10 13h14l-4 14H10z" fill="#7c3aed" />
    <path d="M27 15h8M27 20h6M27 25h8" stroke="#ff8c42" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);

/** The empty bell, for "nothing here yet". */
export const BellArt = ({ size = 120 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
    <path d="M20 104h80l-8 10H28z" fill="#1a2654" />
    <path d="M60 14c-20 0-32 15-32 36v22l-10 14h84l-10-14V50c0-21-12-36-32-36z" fill="#7c3aed" />
    <path d="M60 14c-20 0-32 15-32 36v22l-10 14h42z" fill="#5b21b6" />
    <path d="M48 92a12 12 0 0 0 24 0z" fill="#ffc53d" /><rect x="55" y="6" width="10" height="10" rx="3" fill="#ffc53d" />
    <path d="M86 26l12-8M92 40l14-2" stroke="#ff8c42" strokeWidth="5" strokeLinecap="round" />
  </svg>
);

export const NoteArt = ({ art }: { art: NoteArtId }) => {
  switch (art) {
    case "challenge": return <Plates />;
    case "missed": return <Missed />;
    case "invite": return <Invite />;
    case "cup": return <Cup />;
    case "club": return <ClubMark id="royal" size={42} />;
    case "clubdim": return <ClubMark id="royal" size={42} dim />;
    case "flame": return <Flame size={40} />;
    default: return <Coin />;
  }
};
