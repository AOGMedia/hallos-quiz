import { useState } from "react";
import Sheet from "@/features/shared/Sheet";
import type { ClimbCollection } from "@/lib/api/climb";
import { Hex } from "../art";
import { TIER_INK, TROPHY_MARK } from "../cards";
import { Fill } from "../ui";

type Pick = { k: "trophy"; id: string } | { k: "rank"; category: string } | null;

/** Trophies, and your rank in each category. */
const Badges = ({ col }: { col: ClimbCollection }) => {
  const [pick, setPick] = useState<Pick>(null);
  const got = col.trophies.filter((t) => t.got).length;
  const trophy = pick?.k === "trophy" ? col.trophies.find((t) => t.id === pick.id) : null;
  const rank = pick?.k === "rank" ? col.mastery.find((m) => m.category === pick.category) : null;
  const close = () => setPick(null);

  return (
    <>
      <div className="lb-head"><h2>Trophies</h2><p>{got} of {col.trophies.length}. Some stay hidden until you earn them.</p></div>
      <div className="cx-box" style={{ marginBottom: 30 }}>
        <div className="cx-medals">
          {col.trophies.map((t) => {
            const m = TROPHY_MARK[t.id];
            return (
              <button key={t.id} type="button" className={`cx-medal cx-press ${t.got ? "" : "off"}`} onClick={() => setPick({ k: "trophy", id: t.id })} aria-label={`${t.name}${t.got ? ", earned" : ""}`}>
                <Hex size={64} fill={m?.fill} dim={!t.got}>{t.name === "Hidden" ? "?" : m?.mark}</Hex>
                <b>{t.name}</b>
              </button>
            );
          })}
        </div>
      </div>
      <div className="lb-head"><h2>Category ranks</h2><p>Right answers raise your rank in each category: Bronze, Silver, Gold, then Master.</p></div>
      {col.mastery.length === 0 ? (
        <p className="cx-note">Finish a game and your categories show here.</p>
      ) : (
        <div className="cx-skills">
          {col.mastery.map((m) => (
            <button key={m.category} type="button" className="cx-skill cx-press" onClick={() => setPick({ k: "rank", category: m.category })} aria-label={`${m.category}: ${m.tier ?? "no rank yet"}`}>
              <Hex size={44} fill={m.tier ? TIER_INK[m.tier] : undefined} dim={!m.tier}>{m.tier ? m.tier.charAt(0) : ""}</Hex>
              <div><b>{m.category}</b><Fill v={m.next ? (m.points - m.from) / (m.next.at - m.from) : 1} tone={m.next ? undefined : "#ff8c42"} /></div>
            </button>
          ))}
        </div>
      )}
      {trophy && (
        <Sheet title={trophy.name} onClose={close}>
          <div className="cx-open">
            <Hex size={96} fill={TROPHY_MARK[trophy.id]?.fill} dim={!trophy.got}>{trophy.name === "Hidden" ? "?" : TROPHY_MARK[trophy.id]?.mark}</Hex>
            <h2>{trophy.name}</h2>
            <p className="cx-note">{trophy.how}</p>
            <p className="cx-note">{trophy.got ? "You have this trophy." : "Not earned yet."}</p>
            <div className="lb-acts"><button type="button" className="lb-btn main" onClick={close}>Done</button></div>
          </div>
        </Sheet>
      )}
      {rank && (
        <Sheet title={rank.category} onClose={close}>
          <div className="cx-open">
            <Hex size={96} fill={rank.tier ? TIER_INK[rank.tier] : undefined} dim={!rank.tier}>{rank.tier ? rank.tier.charAt(0) : ""}</Hex>
            <h2>{rank.tier ? `${rank.tier} in ${rank.category}` : rank.category}</h2>
            <p className="cx-note">{rank.next ? `${rank.next.at - rank.points} more right answers for ${rank.next.tier}.` : "Master, the top rank."}</p>
            <dl className="lb-terms cx-terms">
              {col.tiers.map((t) => <div key={t.name}><dt>{t.name}</dt><dd>{t.at} right answers</dd></div>)}
            </dl>
            <div className="lb-acts"><button type="button" className="lb-btn main" onClick={close}>Done</button></div>
          </div>
        </Sheet>
      )}
    </>
  );
};

export default Badges;
