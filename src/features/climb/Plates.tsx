import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { sounds } from "@/features/face-off/sounds";
import { Chest, Flame, Hex } from "./art";
import { LEAGUE_INK } from "./cards";
import { ChestInfoSheet, ChestSheet, MissionsSheet, StreakSheet } from "./sheets";
import { Seg } from "./ui";
import { useClimb } from "./useClimb";
import "./climb.css";
import "./climb4.css";

type Open = null | "streak" | "missions" | "chestInfo" | "daily" | "streak-chest";

/**
 * Today at a glance, under the lobby stage: streak, missions, chest. Each
 * plate opens its own small window. Shows nothing until the server answers,
 * and nothing at all if it can't: the lobby is never held up by it.
 */
const Plates = () => {
  const { data: c } = useClimb();
  const [open, setOpen] = useState<Open>(null);
  const navigate = useNavigate();
  if (!c) return null;

  const done = c.missions.filter((m) => m.progress >= m.goal).length;
  const left = c.missions.length - done;
  const chestReady = c.chest.ready || c.streak.chests > 0;
  const tap = (o: Open) => { sounds.hop(); setOpen(o); };
  // The league plate only shows when the server has leagues; it reads what's already here, no extra request.
  const league = c.collection?.league ?? null;
  const last = league?.last ?? null;
  const close = () => setOpen(null);
  const toPlayers = () => {
    close();
    document.querySelector(".lb-tabs")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <section className={`cx-plates ${league ? "four" : ""}`} aria-label="Today">
        <button type="button" className={`cx-plate cx-press ${c.streak.days ? "hot" : ""}`} onClick={() => tap("streak")} aria-label={`${c.streak.days} day streak. ${c.streak.playedToday ? "Safe for today" : "Play today to keep it"}`}>
          <span className="big lb-num">{c.streak.days}<small>day streak</small></span>
          <span className="lbl">{c.streak.playedToday ? "Safe for today" : c.streak.days ? "Play today to keep it" : "Play today to start one"}</span>
          <span className="art"><Flame size={40} lit={c.streak.days > 0} /></span>
        </button>
        <button type="button" className="cx-plate cx-press" onClick={() => tap("missions")} aria-label={`${done} of 3 missions done today`}>
          <span className="big lb-num">{done}<small>of 3 missions</small></span>
          <span className="lbl">{left ? `${left} left today` : "All done today"}</span>
          <Seg n={done} of={3} tone="#1fbf6b" />
        </button>
        <button
          type="button"
          className={`cx-plate cx-press chest ${chestReady ? "ready" : ""}`}
          onClick={() => tap(c.chest.ready ? "daily" : c.streak.chests > 0 ? "streak-chest" : "chestInfo")}
          aria-label={chestReady ? "A chest is ready to open" : c.chest.opened ? "Daily chest opened. New one tomorrow" : "Daily chest. Finish all 3 missions"}
        >
          <span className="big word">{chestReady ? "Chest ready" : c.chest.opened ? "Opened" : "Daily chest"}</span>
          <span className="lbl">{chestReady ? "Tap to open" : c.chest.opened ? "New one tomorrow" : "Finish all 3 missions"}</span>
          <span className="art"><Chest size={50} state={chestReady ? "ready" : c.chest.opened ? "" : "shut"} /></span>
        </button>
        {league && (
          <button type="button" className="cx-plate cx-press" onClick={() => { sounds.hop(); navigate("/missions?tab=league"); }} aria-label={`${league.name} league. See your place this week`}>
            <span className="big word">{league.name}<small>league</small></span>
            <span className="lbl">{last && last.to > last.from ? "Moved up last week" : "Top 3 move up on Sunday"}</span>
            <span className="art"><Hex size={44} fill={LEAGUE_INK[league.tier]}>{league.name.charAt(0)}</Hex></span>
          </button>
        )}
      </section>

      {open === "streak" && <StreakSheet c={c} onClose={close} onPlay={toPlayers} />}
      {open === "missions" && <MissionsSheet c={c} onClose={close} onAll={() => navigate("/missions")} onChest={() => setOpen("daily")} />}
      {open === "chestInfo" && <ChestInfoSheet c={c} onClose={close} onMissions={() => setOpen("missions")} />}
      {open === "daily" && <ChestSheet kind="daily" onClose={close} />}
      {open === "streak-chest" && <ChestSheet kind="streak" onClose={close} />}
    </>
  );
};

export default Plates;
