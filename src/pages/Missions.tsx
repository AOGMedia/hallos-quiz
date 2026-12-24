import { useState, type ReactNode } from "react";
import { useNavigate, useOutletContext, useSearchParams } from "react-router-dom";
import EmptyState from "@/features/lobby/EmptyState";
import { Chest } from "@/features/climb/art";
import { ChestBar, MissionRows, StreakBody, StreakChestBar, WeekGoals } from "@/features/climb/parts";
import { ChestSheet } from "@/features/climb/sheets";
import { endsIn } from "@/features/climb/time";
import { Fill } from "@/features/climb/ui";
import { todoCount, useClimb } from "@/features/climb/useClimb";
import { StopArt } from "@/features/climb/LookArt";
import Season from "@/features/climb/tabs/Season";
import LeagueTab from "@/features/climb/tabs/LeagueTab";
import Album from "@/features/climb/tabs/Album";
import Badges from "@/features/climb/tabs/Badges";
import Locker from "@/features/climb/tabs/Locker";
import type { ChestKind, Climb } from "@/lib/api/climb";
import "@/features/lobby/lobby.css";
import "@/features/climb/climb.css";
import "@/features/climb/climb4.css";

type Tab = "today" | "season" | "league" | "album" | "badges" | "look";
const TABS: { id: Tab; label: string }[] = [
  { id: "today", label: "Today" }, { id: "season", label: "Season" }, { id: "league", label: "League" },
  { id: "album", label: "Album" }, { id: "badges", label: "Badges" }, { id: "look", label: "Your look" },
];
const isTab = (t: string | null): t is Tab => TABS.some((x) => x.id === t);

/** Missions: today's three, this week's goals, the streak, chests and your level. */
const Missions = () => {
  const { data: c, isLoading, isError, refetch } = useClimb();
  const [chest, setChest] = useState<ChestKind | null>(null);
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const ctx = useOutletContext<{ userProfile?: { nickname: string; avatar: string } } | undefined>();
  const me = { name: ctx?.userProfile?.nickname || "You", avatar: ctx?.userProfile?.avatar || undefined };
  const asked = params.get("tab");
  const col = c?.collection ?? null;
  // Without the album (an older server), only Today exists: the page is as it was.
  const tab: Tab = col && isTab(asked) ? asked : "today";
  const go = (t: Tab) => setParams(t === "today" ? {} : { tab: t }, { replace: true });

  return (
    <main className="lb lb-main">
      <div className="lb-in">
        {isLoading ? (
          <div className="cx-ghosts" aria-busy="true" aria-label="Loading your missions">
            <i className="h" /><i /><i />
          </div>
        ) : isError || !c ? (
          <EmptyState
            title="Your missions didn't load"
            art={<Chest size={96} state="shut" />}
            action={<button className="lb-btn" onClick={() => refetch()}>Try again</button>}
          >
            Check your connection and try again. Your progress is safe.
          </EmptyState>
        ) : (
          <>
            <header className="cx-hero">
              <div>
                <p className="kick">{col ? "Season 1" : "Your level"}</p>
                <h1 className="lb-num">Level {c.level}{col && c.level <= col.road.length && <small>of {col.road.length}</small>}</h1>
                <div className="meter">
                  <Fill v={c.into / c.levelXp} />
                  <p><span><b className="lb-num">{c.into}</b> of {c.levelXp} XP</span><span>Level {c.level + 1} next</span></p>
                </div>
              </div>
              {col && <NextStop c={c} img={me.avatar} onOpen={() => go("season")} />}
            </header>

            {col && (
              <div className="lb-tabs cx-tabs">
                <div role="tablist" aria-label="Missions">
                  {TABS.map((t) => {
                    const n = t.id === "today" ? todoCount(c) - (col.roadChests > 0 ? 1 : 0) : t.id === "season" ? col.roadChests : 0;
                    return (
                      <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => go(t.id)}>
                        {t.label}{n > 0 && <span aria-label={`, ${n} waiting`}>{n}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === "season" && col && <Season c={c} col={col} img={me.avatar} />}
            {tab === "league" && col && <LeagueTab />}
            {tab === "album" && col && <Album col={col} />}
            {tab === "badges" && col && <Badges col={col} />}
            {tab === "look" && col && <Locker col={col} me={me} />}

            {tab === "today" && <div className="cx-cols">
              <div className="cx-stack">
                <section className="cx-box" aria-label="Today's missions">
                  <header><h2>Today&apos;s missions</h2><small>New ones {endsIn(c.dayEnds)}</small></header>
                  <p className="cx-note">Against people or AI players. Every finished game counts.</p>
                  <MissionRows missions={c.missions} />
                  <ChestBar c={c} onOpen={() => setChest("daily")} />
                </section>
                <section className="cx-box" aria-label="This week">
                  <header><h2>This week</h2><small>Ends {endsIn(c.week.ends)}</small></header>
                  <WeekGoals goals={c.week.goals} />
                </section>
              </div>
              <div className="cx-stack">
                <section className="cx-box" aria-label="Streak">
                  <header><h2>Streak</h2><small>Best {c.streak.best}</small></header>
                  <StreakBody c={c} />
                </section>
                <StreakChestBar c={c} onOpen={() => setChest("streak")} />
                <section className="cx-box" aria-label="How XP works">
                  <header><h2>How XP works</h2></header>
                  <dl className="lb-terms cx-terms">
                    <div><dt>Every finished game</dt><dd>10 XP, a win 10 more</dd></div>
                    <div><dt>Missions</dt><dd>30 to 60 XP each</dd></div>
                    <div><dt>Daily chest</dt><dd>{c.chest.xp} XP</dd></div>
                    <div><dt>This week&apos;s goals</dt><dd>150 to 250 XP</dd></div>
                    <div><dt>Each level</dt><dd>{c.levelXp} XP</dd></div>
                  </dl>
                  <p className="cx-note">XP is for your level only. It never changes questions, scores or Morgan Points.</p>
                  <div className="lb-acts"><button type="button" className="lb-btn main" onClick={() => navigate("/lobby")}>Play a game</button></div>
                </section>
              </div>
            </div>}
          </>
        )}
        {chest && <ChestSheet kind={chest} onClose={() => setChest(null)} />}
      </div>
    </main>
  );
};

/** The next stop on the season road, beside your level. */
const NextStop = ({ c, img, onOpen }: { c: Climb; img?: string; onOpen: () => void }): ReactNode => {
  const st = c.collection?.road.find((x) => x.level === c.level + 1);
  if (!st) return null;
  const rarity = c.collection?.cards.find((x) => x.id === st.ref)?.rarity;
  return (
    <button type="button" className="cx-next cx-press" onClick={onOpen}>
      <span className="thumb"><StopArt kind={st.kind} name={st.name} refId={st.ref} img={img} rarity={rarity} /></span>
      <span><small>Next at level {st.level}</small><b>{st.kind === "card" ? `${st.name} card` : st.name}</b></span>
    </button>
  );
};

export default Missions;
