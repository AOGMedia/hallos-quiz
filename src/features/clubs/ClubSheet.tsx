import { useState } from "react";
import Face from "@/features/face-off/Face";
import Sheet from "@/features/shared/Sheet";
import type { MyClub } from "@/lib/api/clubs";
import { ClubMark, Crest } from "./art";
import { clubById, daysLeft, fmt, ladderOf, rankOf, type ClubId } from "./model";
import "./clubs.css";

/** Your picture and name plate wearing a club's look. */
export const ClubLook = ({ id, name, avatar, big = false }: { id: ClubId; name: string; avatar?: string; big?: boolean }) => (
  <span className={`cl-look ${big ? "big" : ""}`} aria-hidden="true">
    <span className="pic cl-ring" data-club={id}>
      <Face name={name} avatar={avatar} side="you" />
      <Crest club={id} at="look" />
    </span>
    <span className="lb-plate" data-club={id}>
      <h3 className="lb-cut">{name}</h3>
      <p>{clubById(id).name}</p>
    </span>
  </span>
);

/** Every club, what it gives, and where you stand. Tap one to see its look. */
export const ClubRows = ({ me, name, avatar }: { me: MyClub; name: string; avatar?: string }) => {
  const ladder = ladderOf(me);
  const current = me.club;
  const [open, setOpen] = useState<ClubId | null>(ladder[rankOf(current) + 1]?.id ?? current);
  const left = me.grace ? daysLeft(me.grace.until) : null;
  return (
    <div className="cl-rows">
      {ladder.map((c) => {
        const here = c.id === current;
        const have = rankOf(c.id) < rankOf(current) && me.balance >= c.at;
        const st = here
          ? left !== null ? ["keep", `${left} ${left === 1 ? "day" : "days"} left`] : ["here", "You are here"]
          : have ? ["have", "Yours"] : ["need", `${fmt(Math.max(0, c.at - me.balance))} MP to go`];
        return (
          <button key={c.id} className={`cl-row ${here ? "here" : ""}`} onClick={() => setOpen(open === c.id ? null : c.id)} aria-expanded={open === c.id}>
            <ClubMark id={c.id} size={40} dim={!here && !have} />
            <span><b>{c.name}</b><small className="lb-num">Hold {fmt(c.at)} MP</small></span>
            <span className={`st ${st[0]}`}><span>{st[1]}</span></span>
            {open === c.id && (
              <span className="cl-open">
                <ClubLook id={c.id} name={name} avatar={avatar} />
                <ul className="cl-perks">{c.perks.map((p) => <li key={p}>{p}</li>)}</ul>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

interface ClubSheetProps {
  me: MyClub;
  name: string;
  avatar?: string;
  onTopUp: (target: ClubId) => void;
  onClose: () => void;
}

/** The clubs, from the lobby strip or a notification. */
const ClubSheet = ({ me, name, avatar, onTopUp, onClose }: ClubSheetProps) => {
  const club = me.club ? clubById(me.club) : null;
  const left = me.grace ? daysLeft(me.grace.until) : null;
  const aim: ClubId | null = me.grace && me.club ? me.club : me.next?.id ?? null;
  return (
    <Sheet title="Morgan clubs" plain onClose={onClose}>
      <div className="cl-head">
        <ClubMark id={me.club ?? "insider"} size={64} dim={!me.club} />
        <div>
          <h2>{club ? `${club.name} club` : "Morgan clubs"}</h2>
          <p>
            You hold <b className="lb-num">{fmt(me.balance)} MP</b>
            {me.grace && club && left !== null ? `. ${left} ${left === 1 ? "day" : "days"} to get back to ${fmt(ladderOf(me).find((c) => c.id === me.club)!.at)}` : ""}
          </p>
        </div>
      </div>
      <ClubRows me={me} name={name} avatar={avatar} />
      <p className="cl-fine">Your club follows the MP you hold. Drop below it and you have {me.graceDays} days to get back before you move down. Clubs change your look, never your questions, scores or prizes.</p>
      <div className="lb-acts">
        {aim && <button className="lb-btn main" onClick={() => onTopUp(aim)}>{me.grace ? `Keep ${clubById(aim).name}` : `Reach ${clubById(aim).name}`}</button>}
        <button className="lb-btn" onClick={onClose}>Done</button>
      </div>
    </Sheet>
  );
};

export default ClubSheet;
