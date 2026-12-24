import type { CSSProperties } from "react";
import type { LookSlot, Rarity, RoadKind } from "@/lib/api/climb";
import { Chest, Crown, Hex, MiniBoard, ModeMark, SoundBars } from "./art";
import { RARITY_INK, cardImg, entranceClass, frameShadow } from "./cards";

/** Your picture with a frame drawn over it. */
export const MiniFrame = ({ name, img, size = 64 }: { name: string; img?: string; size?: number }) => (
  <span className="cx-miniframe" style={{ width: size, height: size }}>
    {img ? <img src={img} alt="" /> : null}
    <i style={{ boxShadow: frameShadow(name) ?? undefined }} />
  </span>
);

/** A tiny stage that plays an entrance when it appears. */
export const EntranceArt = ({ name, img, big = false }: { name: string; img?: string; big?: boolean }) => {
  const s = big ? 120 : 62;
  return (
    <span style={{ position: "relative", display: "block", width: s * 1.3, height: s, overflow: "hidden", borderRadius: 8, background: "#5b2bb0" }}>
      {img && <img key={name} className={entranceClass(name)} src={img} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 20%" }} />}
      <span style={{ position: "absolute", left: -6, bottom: 6, width: "62%", height: big ? 16 : 9, background: "#7c3aed", transform: "skewX(-10deg)" }} />
    </span>
  );
};

const RING_TONE: Record<string, string> = { "Arena bell": "#ff8c42", "Rising call": "#7c3aed", "Pulse alarm": "#1fbf6b", "Royal fanfare": "#ffc53d" };

/** How one locker item looks. */
export const SwatchArt = ({ slot, name, img }: { slot: LookSlot; name: string; img?: string }) => {
  switch (slot) {
    case "title": return <span className="cx-titleplate"><span>{name}</span></span>;
    case "frame": return <MiniFrame name={name} img={img} />;
    case "board": return <MiniBoard name={name} w={110} h={66} />;
    case "entrance": return <EntranceArt name={name} img={img} />;
    case "ringtone": return <SoundBars tone={RING_TONE[name] ?? "#ff8c42"} />;
    case "sound": return <SoundBars tone={name === "Standard" ? "#a9b4dc" : "#7c3aed"} />;
  }
};

const QUICK: Record<string, string> = { "Good one, Wow": "Good one", "Too easy, Rematch?": "Too easy" };

/** The picture on one season road stop. */
export const StopArt = ({ kind, name, refId, img, rarity, big = false }: { kind: RoadKind; name: string; refId: string | null; img?: string; rarity?: Rarity; big?: boolean }) => {
  const k = big ? 1.5 : 1;
  switch (kind) {
    case "card": return <img className="card" src={cardImg(refId ?? "")} alt="" style={{ "--rar": rarity ? RARITY_INK[rarity] : "#a9b4dc", width: 70 * k, height: 86 * k } as CSSProperties} />;
    case "crown": return <span style={{ display: "grid", justifyItems: "center", gap: 4 }}><Crown size={40 * k} /><img className="card" src={cardImg(refId ?? "felix")} alt="" style={{ width: 46 * k, height: 46 * k, borderRadius: 6, objectFit: "cover" }} /></span>;
    case "title": return <span className="cx-titleplate" style={big ? { fontSize: 20, maxWidth: 200 } : undefined}><span>{name}</span></span>;
    case "frame": return <span style={big ? { transform: "scale(1.5)" } : undefined}><MiniFrame name={name} img={img} /></span>;
    case "board": return <MiniBoard name={name} w={big ? 220 : 110} h={big ? 132 : 66} />;
    case "reaction": return <span className="cx-bubble" style={big ? { fontSize: 22, padding: "12px 20px", maxWidth: 240 } : undefined}>{big ? name : QUICK[name] ?? name}</span>;
    case "mode": return <ModeMark mode={name} size={56 * k} />;
    case "chest": return <Chest size={(name === "Big chest" ? 70 : 58) * k} />;
    case "ringtone": return <span style={big ? { transform: "scale(1.6)" } : undefined}><SoundBars tone={RING_TONE[name]} /></span>;
    case "sound": return <span style={big ? { transform: "scale(1.6)" } : undefined}><SoundBars tone="#7c3aed" /></span>;
    case "entrance": return <EntranceArt name={name} img={img} big={big} />;
    case "badge": return <Hex size={56 * k} fill="#7c3aed" ink="#fff">S1</Hex>;
  }
};
