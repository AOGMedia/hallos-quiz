import { UserPlus } from "lucide-react";
import Face, { type Player } from "@/features/face-off/Face";

/** Someone the player could challenge: a person or an AI player. */
export interface Rival extends Player {
  id: string;
  line: string;
  challenge: () => void;
}

interface StageProps {
  me: Player & { line: string };
  rival: Rival | null;
  onSomeoneElse?: () => void;
  onInvite: () => void;
}

/** The top of the lobby: you, face to face with whoever you're looking at. */
const Stage = ({ me, rival, onSomeoneElse, onInvite }: StageProps) => (
  <section aria-label="Your next match">
    <div className="lb-stage">
      <div className="lb-half l">
        <Face name={me.name} avatar={me.avatar} side="you" />
        <div className="lb-plate">
          <h2 className="lb-cut">{me.name}</h2>
          <p>{me.line}</p>
        </div>
      </div>
      <div className="lb-half r">
        {rival && (
          <>
            <Face key={rival.id} name={rival.name} avatar={rival.avatar} side="opp" />
            <div className="lb-plate">
              <h2 className="lb-cut">{rival.name}</h2>
              <p>{rival.line}</p>
            </div>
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
