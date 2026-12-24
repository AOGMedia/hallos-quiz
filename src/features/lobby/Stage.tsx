import { UserPlus } from "lucide-react";
import Face, { type Player } from "@/features/face-off/Face";
import { Crest } from "@/features/clubs/art";
import { clubById, isCrowned, type ClubId } from "@/features/clubs/model";
import "@/features/clubs/clubs.css";
import { frameShadow } from "@/features/climb/cards";
import "@/features/climb/climb4.css";

/** What a player wears from the album (stage 4): a title on their plate, a frame on their picture. */
export interface Worn { title?: string | null; frame?: string | null }
const shownTitle = (w?: Worn | null) => (w?.title && w.title !== "Rookie" ? w.title : null);
const Frame = ({ worn }: { worn?: Worn | null }) => {
  const shadow = frameShadow(worn?.frame);
  return shadow ? <span className="cx-frame" style={{ boxShadow: shadow, zIndex: 0 }} aria-hidden="true" /> : null;
};

/** Someone the player could challenge: a person or an AI player. */
export interface Rival extends Player {
  id: string;
  line: string;
  club?: ClubId | null;
  worn?: Worn | null;
  challenge: () => void;
}

/** One side's name plate, wearing their club: a tag for Insider and Elite, gold for Royal and Icon. */
const Plate = ({ name, line, club, worn }: { name: string; line: string; club?: ClubId | null; worn?: Worn | null }) => (
  <div className="lb-plate" data-club={club ?? undefined}>
    <h2 className="lb-cut">{name}</h2>
    <p>{club && !isCrowned(club) && <span className="cl-tag">{clubById(club).name}</span>}{shownTitle(worn) && <span className="cx-lookline">{shownTitle(worn)}</span>}{line}</p>
    {club && !isCrowned(club) && <Crest club={club} at="plate" />}
  </div>
);

interface StageProps {
  me: Player & { line: string; club?: ClubId | null; worn?: Worn | null };
  rival: Rival | null;
  onSomeoneElse?: () => void;
  onInvite: () => void;
}

/** The top of the lobby: you, face to face with whoever you're looking at. */
const Stage = ({ me, rival, onSomeoneElse, onInvite }: StageProps) => (
  <section aria-label="Your next match">
    <div className="lb-stage">
      <div className="lb-half l" data-club={me.club ?? undefined}>
        <Face name={me.name} avatar={me.avatar} side="you" />
        <Frame worn={me.worn} />
        {isCrowned(me.club) && <Crest club={me.club} at="stage" />}
        <Plate name={me.name} line={me.line} club={me.club} worn={me.worn} />
      </div>
      <div className="lb-half r">
        {rival && (
          <>
            <Face key={rival.id} name={rival.name} avatar={rival.avatar} side="opp" />
            <Frame worn={rival.worn} />
            {isCrowned(rival.club) && <Crest club={rival.club} at="stage" />}
            <Plate name={rival.name} line={rival.line} club={rival.club} worn={rival.worn} />
          </>
        )}
      </div>
    </div>
    <div className="lb-call">
      {rival ? (
        <button className="lb-btn main" onClick={rival.challenge}>
          <span className="lb-cut">Challenge {rival.name}</span>
        </button>
      ) : (
        <button className="lb-btn main" onClick={onInvite}>
          <UserPlus className="w-5 h-5" /> Invite a friend
        </button>
      )}
      {onSomeoneElse && <button className="lb-btn" onClick={onSomeoneElse}>Someone else</button>}
    </div>
  </section>
);

export default Stage;
