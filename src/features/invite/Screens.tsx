import type { ReactNode } from "react";
import HallosLogo from "@/components/icons/AahbibiLogo";
import Face from "@/features/face-off/Face";
import { formatMP } from "@/lib/helpers/formatMP";
import { Someone } from "./art";
import "@/features/lobby/lobby.css";
import "./invite.css";

interface VersusProps {
  /** Left out while they have no player. */
  me?: { name: string; avatar: string };
  friend: { nickname: string; avatarUrl?: string | null };
  /** Is the friend online? Left out when it doesn't matter any more. */
  online?: boolean;
  title: string;
  text: string;
  category?: string | null;
  /** What each player puts in. Left out when nothing is being played for or offered. */
  mp?: number;
  error?: string | null;
  note?: string;
  children: ReactNode;
}

/** You against the friend who invited you: who, for what, and one thing to do. */
export const Versus = ({ me, friend, online, title, text, category, mp, error, note, children }: VersusProps) => (
  <main className="lb iv">
    <div className="iv-stage">
      <HallosLogo className="iv-logo" />
      <div className="iv-half l">
        <div className="pic">{me ? <Face name={me.name} avatar={me.avatar} side="you" /> : <Someone colour="#b794ff" />}</div>
        <div className="name"><div className="lb-cut">{me?.name ?? "You"}</div></div>
      </div>
      <div className={`iv-half r${online ? "" : " away"}`}>
        <div className="pic"><Face name={friend.nickname} avatar={friend.avatarUrl ?? undefined} side="opp" /></div>
        <div className="name">
          <div className="lb-cut">{friend.nickname}</div>
          {online !== undefined && <small className={online ? "on" : ""}>{online ? "Online now" : "Offline"}</small>}
        </div>
      </div>
    </div>
    <div className="iv-say">
      <div>
        <h1 className={friend.nickname.length > 12 ? "long" : ""}>{title}</h1>
        <p className="p">{text}</p>
      </div>
      {mp !== undefined && (
        <dl className={`iv-terms${mp > 0 && category ? "" : " two"}`}>
          {category && <div><dt>Category</dt><dd>{category}</dd></div>}
          {mp > 0 && <div><dt>Each puts in</dt><dd className="lb-num">{formatMP(mp)} MP</dd></div>}
          {mp > 0
            ? <div className="g"><dt>Winner gets</dt><dd className="lb-num">{formatMP(mp * 2)} MP</dd></div>
            : <div className="g"><dt>Morgan Points</dt><dd>Free game</dd></div>}
        </dl>
      )}
      <div className="iv-do">
        {error && <p className="lb-oops" role="alert">{error}</p>}
        {children}
        {note && <p className="n">{note}</p>}
      </div>
    </div>
  </main>
);

/** A page with nobody to show. */
export const Solo = ({ art, title, text, children }: { art: ReactNode; title: string; text: string; children: ReactNode }) => (
  <main className="lb iv iv-solo">
    <HallosLogo className="iv-logo" />
    {art}
    <h1>{title}</h1>
    <p>{text}</p>
    {children}
  </main>
);

export const Opening = () => (
  <main className="lb iv" aria-busy="true">
    <div className="iv-stage wait">
      <HallosLogo className="iv-logo" />
      <div className="iv-half l" />
      <div className="iv-half r" />
    </div>
    <div className="iv-say"><h1 role="status">Opening your invite</h1></div>
  </main>
);
