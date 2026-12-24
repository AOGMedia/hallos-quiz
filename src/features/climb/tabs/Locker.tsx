import { useState } from "react";
import Face from "@/features/face-off/Face";
import { aiAvatar } from "@/features/ai-opponents/avatars";
import { sounds } from "@/features/face-off/sounds";
import { soundEngine } from "@/lib/soundEngine";
import type { ClimbCollection, LookSlot } from "@/lib/api/climb";
import { MiniBoard, Padlock } from "../art";
import { entranceClass, frameShadow } from "../cards";
import { SwatchArt } from "../LookArt";
import { useWear } from "../useClimb";

const SLOTS: { id: LookSlot; label: string }[] = [
  { id: "title", label: "Title" }, { id: "frame", label: "Frame" }, { id: "board", label: "Game board" },
  { id: "entrance", label: "Entrance" }, { id: "ringtone", label: "Ringtone" }, { id: "sound", label: "Sounds" },
];
const SEEN: Record<LookSlot, string> = {
  title: "Everyone you play sees your title.", frame: "Everyone you play sees your frame.", board: "Only you see your game board.",
  entrance: "Plays on your side when a game starts.", ringtone: "Rings when someone challenges you.", sound: "Plays in your games. Only you hear it.",
};

/** Your look: a preview of your plate, and the locker to change it. */
const Locker = ({ col, me }: { col: ClimbCollection; me: { name: string; avatar?: string } }) => {
  const [slot, setSlot] = useState<LookSlot>("title");
  const [replay, setReplay] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const wear = useWear();
  const look = col.look;
  const owned = SLOTS.reduce((n, s) => n + col.items[s.id].filter((i) => i.owned).length, 0);
  const all = SLOTS.reduce((n, s) => n + col.items[s.id].length, 0);

  const pick = (name: string, got: boolean, need: string | null) => {
    if (!got) { setNote(`${name} opens at ${need ? need.charAt(0).toLowerCase() + need.slice(1) : "a later level"}.`); return; }
    setNote(null);
    if (slot === "ringtone") soundEngine.previewRing(name);
    else sounds.tap();
    if (slot === "entrance") setReplay((n) => n + 1);
    if (look[slot] !== name) wear.mutate({ slot, name }, { onError: () => setNote("That didn't save. Check your connection and try again.") });
  };

  return (
    <div className="cx-cols">
      <section className="cx-box" aria-label="How others see you">
        <header><h3>How others see you</h3></header>
        <div className="cx-stagebox" style={{ background: look.board === "Classic" ? "#0a1230" : "#0d1533" }}>
          {look.board !== "Classic" && <MiniBoard name={look.board} />}
          <div className="lb-duo" key={`${look.entrance}-${replay}`}>
            <div className={`lb-half l ${entranceClass(look.entrance)}`}>
              <Face name={me.name} avatar={me.avatar} side="you" />
              {frameShadow(look.frame) && <span className="cx-frame" style={{ boxShadow: frameShadow(look.frame)! }} />}
              <div className="lb-plate"><h2 className="lb-cut">{me.name}</h2><p>{look.title}</p></div>
            </div>
            <div className="lb-half r">
              <Face name="Tunde" avatar={aiAvatar("tunde")} side="opp" />
              <div className="lb-plate"><h2 className="lb-cut">Tunde</h2><p>AI player</p></div>
            </div>
          </div>
        </div>
        <div className="lb-acts" style={{ marginTop: 16 }}>
          <button type="button" className="lb-btn" onClick={() => setReplay((n) => n + 1)}>Play entrance</button>
          <button type="button" className="lb-btn" onClick={() => soundEngine.previewRing(look.ringtone)}>Hear ringtone</button>
        </div>
      </section>
      <section className="cx-box" aria-label="Your locker">
        <header><h3>Your locker</h3><small>{owned} of {all} owned</small></header>
        <div className="lb-chips cx-slots" style={{ marginTop: 10 }}>
          {SLOTS.map((s) => <button key={s.id} type="button" className="lb-chip" aria-pressed={slot === s.id} onClick={() => { setSlot(s.id); setNote(null); }}>{s.label}</button>)}
        </div>
        <p className="cx-note">{SEEN[slot]}</p>
        <div className="cx-swatches">
          {col.items[slot].map((it) => (
            <button key={it.name} type="button" className={`cx-swatch cx-press ${it.owned ? "" : "off"}`} aria-pressed={look[slot] === it.name} onClick={() => pick(it.name, it.owned, it.need)}
              aria-label={`${it.name}: ${it.owned ? (look[slot] === it.name ? "wearing" : "tap to wear") : it.need ?? "locked"}`}>
              {!it.owned && <span className="lock"><Padlock size={13} /></span>}
              <span className="thumb"><SwatchArt slot={slot} name={it.name} img={me.avatar} /></span>
              <b>{it.name}</b>
              <small>{it.owned ? (look[slot] === it.name ? "Wearing" : "Tap to wear") : it.need}</small>
            </button>
          ))}
        </div>
        {note && <p className="cx-note" role="status">{note}</p>}
      </section>
    </div>
  );
};

export default Locker;
