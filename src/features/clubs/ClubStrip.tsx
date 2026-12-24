import type { MyClub } from "@/lib/api/clubs";
import { ClubMark } from "./art";
import { clubById, daysLeft, fmt, ladderOf, rankOf } from "./model";
import "./clubs.css";

/** The lobby's line about your club: where you are, the ladder, and a tap for the rest. */
const ClubStrip = ({ me, onOpen }: { me: MyClub; onOpen: () => void }) => {
  const ladder = ladderOf(me);
  const club = me.club ? clubById(me.club) : null;
  const left = me.grace ? daysLeft(me.grace.until) : null;
  const at = rankOf(me.club);
  const line = me.grace && club
    ? <span className="warn">{left} {left === 1 ? "day" : "days"} to keep it. {fmt(me.grace.need)} MP to go</span>
    : me.next
      ? <span><span className="mp lb-num">{fmt(me.balance)} MP</span>, {fmt(me.next.need)} more for {clubById(me.next.id).name}</span>
      : <span><span className="mp lb-num">{fmt(me.balance)} MP</span>, the top club</span>;
  return (
    <button className={`cl-strip ${me.grace ? "grace" : ""}`} onClick={onOpen} aria-label="Morgan clubs">
      <ClubMark id={me.club ?? "insider"} size={48} dim={!me.club} />
      <span className="who"><b>{club ? `${club.name} club` : "Morgan clubs"}</b>{line}</span>
      <span className="cl-ladder" aria-hidden="true">
        {ladder.map((c, i) => {
          const from = i === 0 ? 0 : ladder[i - 1].at;
          const fill = i <= at ? 1 : Math.max(0, Math.min(1, (me.balance - from) / (c.at - from)));
          return (
            <span key={c.id} className={i <= at ? "in" : ""}>
              <i><b style={{ transform: `scaleX(${fill})` }} /></i>
              <em><ClubMark id={c.id} size={16} dim={i > at} />{c.name}</em>
            </span>
          );
        })}
      </span>
      <span className="go">{me.grace ? "Keep it" : club ? "Your club" : "See clubs"}</span>
    </button>
  );
};

export default ClubStrip;
