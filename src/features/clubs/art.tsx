import type { ClubId } from "./model";
import { isCrowned } from "./model";
import royal from "./crowns/royal.svg";
import icon from "./crowns/icon.svg";
import insider from "./crowns/insider.svg";
import elite from "./crowns/elite.svg";

const G = "#ffc53d", O = "#ff8c42", P = "#7c3aed", W = "#ffffff", INK = "#1c0d02", K = "#1a2654", K2 = "#26336b";

const PICS: Record<ClubId, string> = { insider, elite, royal, icon };

/** Each club's mark. Insider and Elite are pins; Royal and Icon are crowns. */
export const ClubMark = ({ id, size = 48, dim = false }: { id: ClubId; size?: number; dim?: boolean }) => {
  if (isCrowned(id)) return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path d="M4 14l11 10 9-18 9 18 11-10-5 26H9z" fill={dim ? K2 : G} />
      <path d="M9 34h30v6H9z" fill={dim ? "#3a4a8c" : id === "icon" ? O : "#e0a420"} />
      {id === "icon" && !dim && [15, 24, 33].map((x) => <circle key={x} cx={x} cy="37" r="2.2" fill={W} />)}
      {id === "icon" && !dim && <circle cx="24" cy="6" r="3" fill={O} />}
    </svg>
  );
  const n = id === "insider" ? 1 : 2;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path d="M8 4h36l-4 40H4z" fill={dim ? K : id === "insider" ? P : O} />
      {Array.from({ length: n }, (_, i) => (
        <path key={i} d={`M14 ${n === 1 ? 22 : 16 + i * 12}l10-8 10 8v6l-10-8-10 8z`} fill={dim ? "#3a4a8c" : id === "insider" ? W : INK} />
      ))}
    </svg>
  );
};

export type CrestSpot = "stage" | "plate" | "poster" | "pod" | "row" | "me" | "duo" | "look";

/**
 * The crown or pin on someone's picture. Put it inside the picture's frame
 * (or name plate, for "plate"); the frame needs position: relative.
 * Crowns sit on the head, pins at a corner. Nothing for players without a club.
 */
export const Crest = ({ club, at }: { club: ClubId | null | undefined; at: CrestSpot }) =>
  club ? <img className={`cl-crest ${at} ${isCrowned(club) ? "crown" : "pin"}`} src={PICS[club]} alt="" aria-hidden="true" decoding="async" /> : null;

/** Read out after a name, for screen readers. */
export const clubLabel = (club: ClubId | null | undefined) => (club ? `, ${club[0].toUpperCase()}${club.slice(1)} club` : "");
