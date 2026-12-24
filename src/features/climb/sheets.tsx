import { useNavigate } from "react-router-dom";
import Sheet from "@/features/shared/Sheet";
import { buzz, sounds } from "@/features/face-off/sounds";
import type { ChestKind, Climb } from "@/lib/api/climb";
import CardTile from "./CardTile";
import "./climb4.css";
import { Chest } from "./art";
import { ChestBar, MissionRows, StreakBody } from "./parts";
import { CountUp, Fill, Seg } from "./ui";
import { useOpenChest } from "./useClimb";

/** Tap the chest, it shakes, it opens: the XP inside. */
const CHEST_NAME: Record<ChestKind, string> = { daily: "Daily chest", streak: "Streak chest", road: "Season chest" };

export const ChestSheet = ({ kind, onClose }: { kind: ChestKind; onClose: () => void }) => {
  const open = useOpenChest();
  const navigate = useNavigate();
  const got = open.data?.opened;
  const tap = () => {
    if (open.isPending || got) return;
    sounds.tap();
    open.mutate(kind, {
      onSuccess: () => { sounds.right(); buzz([20, 50, 30]); },
    });
  };
  const levelXp = open.data?.state.levelXp ?? 250;
  return (
    <Sheet title={CHEST_NAME[kind]} plain locked={open.isPending} onClose={onClose}>
      <div className="cx-open">
        <p className="cx-kick">{CHEST_NAME[kind]}</p>
        {!got ? (
          <>
            <button type="button" className="cx-tapchest" onClick={tap} aria-label="Open the chest" disabled={open.isPending}>
              <Chest size={150} state="shake" />
            </button>
            <h2>{open.isError ? "It didn't open" : open.isPending ? "Opening" : "Tap the chest"}</h2>
            {open.isError && (
              <>
                <p className="cx-note">Check your connection and try again. Your chest is still here.</p>
                <button type="button" className="lb-btn main" onClick={tap}>Try again</button>
              </>
            )}
          </>
        ) : (
          <>
            {got.cards && got.cards.length > 0 ? (
              <div className="cx-reveal">
                {got.cards.map((t) => {
                  const card = open.data?.state.collection?.cards.find((c) => c.id === t.id);
                  return card ? <CardTile key={t.id} id={t.id} rarity={card.rarity} copies={t.copies} goldAt={open.data?.state.collection?.goldAt} fresh /> : null;
                })}
              </div>
            ) : <Chest size={110} />}
            {got.cards && got.cards.length > 0 && <p className="cx-note">{got.cards.map((t) => (t.fresh ? `${t.id.charAt(0).toUpperCase()}${t.id.slice(1)} is new in your album` : t.gold ? `${t.id.charAt(0).toUpperCase()}${t.id.slice(1)} is now Gold` : `Another ${t.id.charAt(0).toUpperCase()}${t.id.slice(1)}`)).join(". ")}.</p>}
            <h2>{got.levelUp ? `Level ${got.levelUp} reached` : "XP for you"}</h2>
            <span className="cx-gain lb-num">+<CountUp to={got.xp} /><small>XP</small></span>
            <div className="cx-meter">
              <Fill from={got.levelUp ? 0 : (got.fromXp % levelXp) / levelXp} v={(got.toXp % levelXp) / levelXp} />
              <p>Level {Math.floor(got.toXp / levelXp) + 1}, {levelXp - (got.toXp % levelXp)} XP to the next</p>
            </div>
            <div className="lb-acts">
              <button type="button" className="lb-btn main" onClick={onClose}>Done</button>
              <button type="button" className="lb-btn" onClick={() => { onClose(); navigate("/missions"); }}>See missions</button>
            </div>
          </>
        )}
      </div>
    </Sheet>
  );
};

/** The lobby's streak plate, opened. */
export const StreakSheet = ({ c, onClose, onPlay }: { c: Climb; onClose: () => void; onPlay: () => void }) => (
  <Sheet title="Streak" onClose={onClose}>
    <StreakBody c={c} />
    <dl className="lb-terms cx-terms">
      <div><dt>Every {c.streak.every} days in a row</dt><dd>A streak shield and a streak chest</dd></div>
      <div><dt>Best streak</dt><dd>{c.streak.best} {c.streak.best === 1 ? "day" : "days"}</dd></div>
    </dl>
    <div className="lb-acts">
      {!c.streak.playedToday && <button type="button" className="lb-btn main" onClick={onPlay}>Play a game</button>}
      <button type="button" className={`lb-btn ${c.streak.playedToday ? "main" : ""}`} onClick={onClose}>Done</button>
    </div>
  </Sheet>
);

/** The lobby's missions plate, opened. */
export const MissionsSheet = ({ c, onClose, onAll, onChest }: { c: Climb; onClose: () => void; onAll: () => void; onChest: () => void }) => (
  <Sheet title="Today's missions" lead="Against people or AI players. New ones at midnight." onClose={onClose}>
    <MissionRows missions={c.missions} />
    <ChestBar c={c} onOpen={onChest} />
    <div className="lb-acts">
      <button type="button" className="lb-btn main" onClick={onAll}>All missions</button>
      <button type="button" className="lb-btn" onClick={onClose}>Done</button>
    </div>
  </Sheet>
);

/** The chest plate before it's ready. */
export const ChestInfoSheet = ({ c, onClose, onMissions }: { c: Climb; onClose: () => void; onMissions: () => void }) => {
  const done = c.missions.filter((m) => m.progress >= m.goal).length;
  return (
    <Sheet title="Daily chest" plain onClose={onClose}>
      <div className="cx-open">
        <Chest size={110} state={c.chest.opened ? "" : "shut"} />
        <h2>{c.chest.opened ? "Opened today" : "Daily chest"}</h2>
        <p className="cx-note">
          {c.chest.opened ? "A new chest comes with tomorrow's missions." : `Finish all 3 missions to open it. It holds ${c.chest.xp} XP.`}
        </p>
        <div className="cx-segwrap"><Seg n={done} of={3} tone="#1fbf6b" /></div>
      </div>
      <div className="lb-acts">
        <button type="button" className="lb-btn main" onClick={onMissions}>See missions</button>
      </div>
    </Sheet>
  );
};
