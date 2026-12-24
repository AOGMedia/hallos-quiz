import { useState } from "react";
import { useNavigate } from "react-router-dom";
import EmptyState from "@/features/lobby/EmptyState";
import Face from "@/features/face-off/Face";
import Sheet from "@/features/shared/Sheet";
import type { League } from "@/lib/api/climb";
import { Hex } from "../art";
import { LEAGUE_INK, cardImg } from "../cards";
import { endsIn } from "../time";
import { useLeague } from "../useClimb";

const nth = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["st", "nd", "rd"][(n % 10) - 1] ?? "th"}`;
type Row = League["rows"][number];

const Pic = ({ r }: { r: Row }) => <Face name={r.nickname} avatar={r.avatarUrl ?? undefined} side={r.me ? "you" : "opp"} lazy />;

/** How leagues work, in a few lines. */
const HowSheet = ({ onClose }: { onClose: () => void }) => (
  <Sheet title="How leagues work" onClose={onClose}>
    <dl className="lb-terms cx-terms">
      <div><dt>Your group</dt><dd>Up to 12 players in your league</dd></div>
      <div><dt>What counts</dt><dd>XP from Monday to Sunday</dd></div>
      <div><dt>Top 3</dt><dd>Move up a league</dd></div>
      <div><dt>Bottom 3</dt><dd>Move down, in groups of 8 or more</dd></div>
      <div><dt>Gold league</dt><dd>The Yemi card and a trophy</dd></div>
      <div><dt>Diamond league</dt><dd>The Pixel card</dd></div>
    </dl>
    <p className="cx-note">Your first game of the week puts you in a group. Leagues are for fun: they never change questions, scores or Morgan Points.</p>
    <div className="lb-acts"><button type="button" className="lb-btn main" onClick={onClose}>Got it</button></div>
  </Sheet>
);

const LeagueArt = () => (
  <svg width="120" height="96" viewBox="0 0 120 96" aria-hidden="true">
    <rect x="8" y="52" width="32" height="34" fill="#26336b" />
    <rect x="44" y="34" width="32" height="52" fill="#ffc53d" />
    <rect x="80" y="62" width="32" height="24" fill="#26336b" />
    <circle cx="60" cy="20" r="11" fill="#7c3aed" />
    <path d="M4 86h112" stroke="#3a4a8c" strokeWidth="3" />
  </svg>
);

/** This week's league: the podium, the rest, and where you stand. */
const LeagueTab = () => {
  const { data: L, isLoading, isError, refetch } = useLeague(true);
  const [how, setHow] = useState(false);
  const navigate = useNavigate();

  if (isLoading) return <div className="cx-ghosts" aria-busy="true" aria-label="Loading your league"><i className="h" /><i /><i /></div>;
  if (isError || !L) {
    return (
      <EmptyState title="Your league didn't load" art={<LeagueArt />} action={<button type="button" className="lb-btn" onClick={() => refetch()}>Try again</button>}>
        Check your connection and try again. Your XP is safe.
      </EmptyState>
    );
  }

  const last = L.last;
  const lastLine = last ? `Last week: ${nth(last.place)} of ${last.of} in ${L.leagues[last.from]}${last.to > last.from ? `, up to ${L.leagues[last.to]}` : last.to < last.from ? `, down to ${L.leagues[last.to]}` : ""}.` : null;

  if (!L.joined) {
    return (
      <section className="cx-box" aria-label={`${L.name} league`}>
        <header><h3>{L.name} league</h3><button type="button" className="cx-link" onClick={() => setHow(true)}>How it works</button></header>
        <div className="cx-league-empty">
          <LeagueArt />
          <h3>Play a game to join this week&apos;s race</h3>
          <p>Your first finished game puts you in a group of 12. The top 3 on Sunday move up.</p>
          {lastLine && <p>{lastLine}</p>}
          <button type="button" className="lb-btn main" onClick={() => navigate("/lobby")}>Play a game</button>
        </div>
        {how && <HowSheet onClose={() => setHow(false)} />}
      </section>
    );
  }

  const rows = L.rows;
  const meAt = rows.findIndex((r) => r.me) + 1;
  const up = L.moveUp ?? 3;
  const down = L.moveDown ?? 0;
  const toTop = meAt > up && rows[up - 1] ? rows[up - 1].xp - rows[meAt - 1].xp + 1 : 0;
  const nextTier = L.tier + 1 < L.leagues.length ? L.leagues[L.tier + 1] : null;
  const prize = nextTier === "Gold" ? "yemi" : nextTier === "Diamond" ? "pixel" : null;
  const podium = [1, 0, 2].filter((i) => rows[i]);

  return (
    <div className="cx-cols">
      <section className="cx-box" aria-label={`${L.name} league`}>
        <header><h3>{L.name} league</h3>{L.ends && <small>Ends {endsIn(L.ends)}</small>}</header>
        <div className="cx-tierline">{L.leagues.map((t, i) => <span key={t} className={i < L.tier ? "past" : i === L.tier ? "now" : ""}><i />{t}</span>)}</div>
        <div className="cx-podium">
          {podium.map((i) => {
            const r = rows[i];
            return (
              <div key={r.userId} className={`cx-pod p${i + 1} ${r.me ? "me" : ""}`}>
                <span className="pic"><Pic r={r} /></span>
                <span className="step"><b>{i + 1}</b><span className="lb-cut">{r.me ? "You" : r.nickname}</span><small className="lb-num">{r.xp} XP</small></span>
              </div>
            );
          })}
        </div>
        {rows.length > 3 && <div className="cx-cut up">Top {up} move up</div>}
        <div className="cx-rows">
          {rows.slice(3).map((r, k) => {
            const pos = k + 4;
            return (
              <div key={r.userId}>
                {down > 0 && pos === rows.length - down + 1 && <div className="cx-cut down">Bottom {down} move down</div>}
                <div className={`cx-row ${r.me ? "me" : ""}`}>
                  <span className="pos lb-num">{pos}</span><span className="pic"><Pic r={r} /></span>
                  <span className="nm lb-cut">{r.me ? `${r.nickname} (you)` : r.nickname}</span><span className="xp lb-num">{r.xp}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
      <section className="cx-box" aria-label="Your place">
        <header><h3>Your place</h3><button type="button" className="cx-link" onClick={() => setHow(true)}>How it works</button></header>
        <div className="cx-big lb-num">{nth(meAt)}<small>of {rows.length}</small></div>
        <p className="cx-note">{meAt <= up ? "You are in the move-up places. Hold on until Sunday." : `${toTop} XP more puts you in the top ${up}. A win and a mission will do it.`}</p>
        {lastLine && <p className="cx-note">{lastLine}</p>}
        {nextTier && (
          <div className="cx-chestbar">
            <Hex size={48} fill={LEAGUE_INK[L.tier + 1]}>{nextTier.charAt(0)}</Hex>
            <div><b>Move up to {nextTier}</b>{prize && <span className="cx-note">and win the {prize === "yemi" ? "Yemi" : "Pixel"} card</span>}</div>
            {prize && <img src={cardImg(prize)} alt="" style={{ width: 46, height: 56, objectFit: "cover", borderRadius: 6, borderBottom: "3px solid #ffc53d" }} />}
          </div>
        )}
      </section>
      {how && <HowSheet onClose={() => setHow(false)} />}
    </div>
  );
};

export default LeagueTab;
