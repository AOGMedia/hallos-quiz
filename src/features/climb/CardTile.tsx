import type { CSSProperties } from "react";
import type { Rarity } from "@/lib/api/climb";
import { Padlock } from "./art";
import { RARITY_INK, cardImg, cardName } from "./cards";

/** One album card: its picture, rarity edge, copies toward Gold, or a lock while it's still to win. */
const CardTile = ({ id, rarity, copies, goldAt = 3, fresh, onOpen }: { id: string; rarity: Rarity; copies: number; goldAt?: number; fresh?: boolean; onOpen?: () => void }) => {
  const owned = copies > 0;
  const gold = copies >= goldAt;
  return (
    <button
      type="button"
      className={`cx-card cx-press ${owned ? "" : "locked"} ${fresh ? "fresh" : ""} ${gold ? "is-gold" : ""}`}
      style={{ "--rar": RARITY_INK[rarity] } as CSSProperties}
      onClick={onOpen}
      aria-label={owned ? `${cardName(id)}, ${rarity}${gold ? ", Gold edition" : copies > 1 ? `, ${copies} of ${goldAt} for Gold` : ""}` : `${cardName(id)}, not collected yet`}
    >
      <img src={cardImg(id)} alt="" loading="lazy" decoding="async" />
      {!owned && <span className="lockmark"><Padlock size={14} /></span>}
      {gold ? <span className="gold">Gold</span> : owned && copies > 1 ? <span className="count">{copies} of {goldAt}</span> : null}
      <span className="plate"><b>{cardName(id)}</b></span>
    </button>
  );
};

export default CardTile;
