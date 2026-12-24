import type { Climb, ClimbMission, ClimbWeekGoal } from "@/lib/api/climb";
import { Chest, Flame, Shield } from "./art";
import { DAY_LETTERS, DAY_NAMES } from "./time";
import { Fill, Seg } from "./ui";

/** Today's three missions, each with how far along it is. */
export const MissionRows = ({ missions }: { missions: ClimbMission[] }) => (
  <ul className="cx-missions">
    {missions.map((m) => {
      const done = m.progress >= m.goal;
      return (
        <li key={m.id} className={`cx-mission ${done ? "done" : ""}`}>
          <span className="n lb-num" aria-hidden="true">{m.progress}<small>/{m.goal}</small></span>
          <div><div className="t">{m.text}</div><Fill v={m.progress / m.goal} /></div>
          <span className="xp">{done ? "Done" : `+${m.xp} XP`}</span>
          <span className="sr-only">{done ? "done" : `${m.progress} of ${m.goal}`}</span>
        </li>
      );
    })}
  </ul>
);

export const WeekGoals = ({ goals }: { goals: ClimbWeekGoal[] }) => (
  <ul className="cx-week">
    {goals.map((w) => (
      <li key={w.id} className={w.done ? "done" : ""}>
        <span className="t">{w.text}</span>
        <span className="r lb-num">{w.done ? "Done" : `${w.progress} of ${w.goal}`}</span>
        <Fill v={w.progress / w.goal} />
        <small>{w.reward}</small>
      </li>
    ))}
  </ul>
);

/** Monday to Sunday: the days played this week. */
export const WeekStrip = ({ c }: { c: Climb }) => (
  <div className="cx-days" role="list" aria-label="Days played this week">
    {c.streak.week.map((d, i) => (
      <span key={d.day} role="listitem" className={`${d.played ? "lit" : ""} ${d.today ? "today" : ""}`} aria-label={`${DAY_NAMES[i]}${d.today ? ", today" : ""}: ${d.played ? "played" : d.future ? "still to come" : "not played"}`}>
        <i />{DAY_LETTERS[i]}
      </span>
    ))}
  </div>
);

export const Shields = ({ c }: { c: Climb }) => {
  const { shields, every, maxShields } = c.streak;
  return (
    <div className="cx-shields">
      {shields ? Array.from({ length: shields }, (_, i) => <Shield key={i} size={24} />) : <Shield size={24} dim />}
      <span>
        {shields
          ? `${shields} streak shield${shields > 1 ? "s" : ""}. Each saves one missed day${shields >= maxShields ? `. You hold the most (${maxShields})` : ""}`
          : `A shield every ${every} days in a row`}
      </span>
    </div>
  );
};

/** The streak: days, flame, this week, shields. */
export const StreakBody = ({ c }: { c: Climb }) => (
  <>
    <div className="cx-streak">
      <span className={`num lb-num ${c.streak.days ? "" : "cold"}`}>{c.streak.days}<small>{c.streak.days === 1 ? "day" : "days"}</small></span>
      <Flame size={56} lit={c.streak.days > 0} />
    </div>
    <p className="cx-note">
      {c.streak.playedToday
        ? "Safe for today. Come back tomorrow."
        : c.streak.days
        ? "Finish one game today to keep it. Any game counts, even a loss."
        : "Finish one game today to start a streak."}
    </p>
    <WeekStrip c={c} />
    <Shields c={c} />
  </>
);

/** The daily chest bar under the missions. */
export const ChestBar = ({ c, onOpen }: { c: Climb; onOpen: () => void }) => {
  const done = c.missions.filter((m) => m.progress >= m.goal).length;
  return (
    <div className={`cx-chestbar ${c.chest.ready ? "ready" : ""}`}>
      <Chest size={54} state={c.chest.ready ? "ready" : c.chest.opened ? "" : "shut"} />
      <div>
        <b>{c.chest.ready ? "Your chest is ready" : c.chest.opened ? "Opened today" : "Daily chest"}</b>
        <Seg n={done} of={3} tone="#1fbf6b" />
      </div>
      <button type="button" className={`lb-btn ${c.chest.ready ? "main" : ""}`} disabled={!c.chest.ready} onClick={onOpen}>
        {c.chest.opened ? "Opened" : "Open"}
      </button>
    </div>
  );
};

/** A streak chest waiting, earned at every 7 days in a row. */
export const StreakChestBar = ({ c, onOpen }: { c: Climb; onOpen: () => void }) =>
  c.streak.chests > 0 ? (
    <div className="cx-chestbar ready">
      <Chest size={54} state="ready" />
      <div>
        <b>{c.streak.chests > 1 ? `${c.streak.chests} streak chests` : "Streak chest"}</b>
        <span className="cx-note">For {c.streak.every} days in a row</span>
      </div>
      <button type="button" className="lb-btn main" onClick={onOpen}>Open</button>
    </div>
  ) : null;
