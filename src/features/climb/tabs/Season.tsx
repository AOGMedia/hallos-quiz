import { useEffect, useRef, useState } from "react";
import Sheet from "@/features/shared/Sheet";
import type { Climb, ClimbCollection } from "@/lib/api/climb";
import { Crown, Padlock } from "../art";
import { KIND_LABEL, KIND_LINE } from "../cards";
import { StopArt } from "../LookArt";
import { ChestSheet } from "../sheets";

type Stop = ClimbCollection["road"][number];

/** The season road: thirty stops, one per level, then crowns for good. */
const Season = ({ c, col, img }: { c: Climb; col: ClimbCollection; img?: string }) => {
  const road = useRef<HTMLDivElement>(null);
  const [stop, setStop] = useState<Stop | null>(null);
  const [chest, setChest] = useState(false);
  const rarity = (id: string | null) => col.cards.find((x) => x.id === id)?.rarity;

  useEffect(() => {
    const box = road.current;
    const el = box?.querySelector<HTMLElement>("[data-now]");
    // Bring your next stop in from the left, with the one before it still showing.
    if (box && el) box.scrollLeft += el.getBoundingClientRect().left - box.getBoundingClientRect().left - el.offsetWidth - 40;
  }, []);

  return (
    <>
      {col.roadChests > 0 && (
        <div className="cx-chestbar cx-roadchest">
          <StopArt kind="chest" name="Chest" refId={null} />
          <div><b>{col.roadChests === 1 ? "A season chest is waiting" : `${col.roadChests} season chests are waiting`}</b><span>A card and {col.roadChestXp} XP inside</span></div>
          <button type="button" className="lb-btn main" onClick={() => setChest(true)}>Open</button>
        </div>
      )}
      <div className="lb-head"><h2>Season road</h2><p>Every level opens something new. Tap any stop to see it.</p></div>
      <div className="cx-road" ref={road} role="list" aria-label="Season road">
        {col.road.map((st) => {
          const now = st.level === c.level + 1;
          return (
            <button key={st.level} type="button" role="listitem" className={`cx-stop cx-press ${st.got ? "got" : ""} ${now ? "now" : ""}`} onClick={() => setStop(st)} {...(now ? { "data-now": "" } : {})}
              aria-label={`Level ${st.level}: ${st.name}${st.soon ? ", coming soon" : st.got ? ", unlocked" : ""}`}>
              <span className="lv lb-num">{st.level}</span>
              {!st.got && <span className="lock"><Padlock size={13} tone={now ? "#ff8c42" : "#56649c"} /></span>}
              <span className="thumb"><StopArt kind={st.kind} name={st.name} refId={st.ref} img={img} rarity={rarity(st.ref) ?? undefined} /></span>
              {st.soon && <span className="cx-soon"><span>Soon</span></span>}
              <span className="name">{st.kind === "card" ? `${st.name} card` : st.name}</span>
            </button>
          );
        })}
      </div>
      <div className="cx-crowns">
        <Crown size={52} />
        <div>
          <b>{col.crowns > 0 ? `${col.crowns} ${col.crowns === 1 ? "crown" : "crowns"}` : "Past level 30: crowns"}</b>
          <p>Every {col.crownXp} XP after the road earns a crown on your plate. There is no top.</p>
        </div>
      </div>
      {stop && (
        <Sheet title={`Level ${stop.level}`} onClose={() => setStop(null)}>
          <div className="cx-open">
            <p className="cx-kick">Level {stop.level}, {KIND_LABEL[stop.kind]}</p>
            <StopArt kind={stop.kind} name={stop.name} refId={stop.ref} img={img} rarity={rarity(stop.ref) ?? undefined} big />
            <h2>{stop.kind === "card" ? `${stop.name} card` : stop.name}</h2>
            <p className="cx-note">{KIND_LINE[stop.kind]}</p>
            <p className="cx-note">{stop.soon ? "Coming in the next update. Reach this level and it is yours the day it lands." : stop.got ? "You have this." : `Reach level ${stop.level} to unlock it. ${(stop.level - 1) * c.levelXp - c.xp} XP to go.`}</p>
            <div className="lb-acts"><button type="button" className="lb-btn main" onClick={() => setStop(null)}>Done</button></div>
          </div>
        </Sheet>
      )}
      {chest && <ChestSheet kind="road" onClose={() => setChest(false)} />}
    </>
  );
};

export default Season;
