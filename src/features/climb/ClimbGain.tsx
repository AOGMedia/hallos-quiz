import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { forgetMatch } from "@/features/face-off/match";
import { sounds } from "@/features/face-off/sounds";
import type { ClimbCollection, ClimbToken } from "@/lib/api/climb";
import { Chest, Crown, Flame, Hex, Shield } from "./art";
import { KIND_LABEL, RARITY_INK, TIER_INK, TROPHY_MARK, cardImg, cardName } from "./cards";
import { ChestSheet } from "./sheets";
import { CountUp, Fill } from "./ui";
import { useClimbGain } from "./useClimb";
import "@/features/lobby/lobby.css";
import "./climb.css";
import "./climb4.css";

const SLOT_WORD: Record<string, string> = { title: "title", frame: "frame", board: "game board", entrance: "entrance", ringtone: "ringtone", sound: "sound pack" };

const tokenView = (t: ClimbToken, col?: ClimbCollection | null) => {
  switch (t.t) {
    case "mission": return { art: <Hex size={40} fill="#1fbf6b">{t.n}/3</Hex>, title: t.n >= t.of ? "All 3 missions done" : "Mission done", sub: `${t.n} of ${t.of} today` };
    case "streak": return { art: <Flame size={38} />, title: `${t.n} day streak`, sub: "Safe for today" };
    case "saved": return { art: <Shield size={34} />, title: t.n > 1 ? `${t.n} shields used` : "Shield used", sub: "It saved your streak" };
    case "shield": return { art: <Shield size={34} />, title: "Streak shield", sub: "Saves one missed day" };
    case "weekly": return { art: <Hex size={40} fill="#ff8c42">W</Hex>, title: t.text, sub: t.reward };
    case "level": return { art: <Hex size={40} fill="#7c3aed" ink="#fff">{t.n}</Hex>, title: `Level ${t.n}`, sub: "Reached" };
    case "chest": return { art: <Chest size={40} />, title: t.kind === "streak" ? "Streak chest earned" : "Daily chest ready", sub: "Open it below" };
    case "card": {
      const rar = col?.cards.find((c) => c.id === t.id)?.rarity;
      return {
        art: <img src={cardImg(t.id)} alt="" style={{ borderBottom: `3px solid ${rar ? RARITY_INK[rar] : "#a9b4dc"}` }} />,
        title: t.gold ? `${cardName(t.id)}, Gold edition` : t.fresh ? `${cardName(t.id)} card` : `${cardName(t.id)}, copy ${t.copies}`,
        sub: t.gold ? "3 copies made it Gold" : t.fresh ? "New in your album" : `${Math.max(0, (col?.goldAt ?? 3) - t.copies)} more for Gold`,
      };
    }
    case "set": return { art: <Hex size={40} fill="#b794ff">{t.name.charAt(0)}</Hex>, title: `${t.name} complete`, sub: `New ${SLOT_WORD[t.reward.slot] ?? "item"}: ${t.reward.name}` };
    case "trophy": {
      const m = TROPHY_MARK[t.id];
      return { art: <Hex size={40} fill={m?.fill}>{m?.mark ?? "T"}</Hex>, title: col?.trophies.find((x) => x.id === t.id)?.name ?? "Trophy", sub: "Trophy earned" };
    }
    case "mastery": return { art: <Hex size={40} fill={TIER_INK[t.tier]}>{t.tier.charAt(0)}</Hex>, title: `${t.tier} in ${t.category}`, sub: "Category rank up" };
    case "unlock": return { art: <Hex size={40} fill="#7c3aed" ink="#fff">{t.level}</Hex>, title: t.name, sub: t.soon ? `${KIND_LABEL[t.kind]}, coming soon` : `${KIND_LABEL[t.kind]} unlocked` };
    case "crown": return { art: <Crown size={38} />, title: `${t.n} crowns`, sub: "Past the end of the road" };
    case "ladder":
      return {
        art: <Hex size={40} fill={t.won ? "#1fbf6b" : "#a9b4dc"}>{t.step}</Hex>,
        title: t.top ? "Top of the ladder" : t.won ? `Ladder step ${t.step} of ${t.of}` : "Your climb ends here",
        sub: t.top ? "All six beaten in a row" : t.won && t.next ? `Next up: ${cardName(t.next)}` : `Best climb: ${t.best ?? t.step} of ${t.of}`,
      };
    case "boss":
      return {
        art: <img src={cardImg(t.key)} alt="" style={{ borderBottom: `3px solid ${RARITY_INK.Legendary}` }} />,
        title: t.won ? `Boss ${cardName(t.key)} beaten` : `Boss ${cardName(t.key)} wins this one`,
        sub: t.won ? "Legendary card in your album" : t.left ? `${t.left} ${t.left === 1 ? "try" : "tries"} left today` : "Back tomorrow with 3 more tries",
      };
    default: return null;
  }
};

/**
 * What a finished game gave: XP, the level bar, and anything it moved on
 * (missions, streak, shields, the week). Waits quietly for the server's
 * count; if it never comes, nothing shows and the result screen is unchanged.
 */
const ClimbGain = ({ matchId, ready }: { matchId: string; ready: boolean }) => {
  const { gain, climb } = useClimbGain(matchId, ready);
  const navigate = useNavigate();
  const [chest, setChest] = useState<"daily" | "streak" | null>(null);
  const played = useRef(false);

  useEffect(() => {
    if (!gain || played.current) return;
    played.current = true;
    const t = window.setTimeout(() => sounds.hop(), 450);
    return () => window.clearTimeout(t);
  }, [gain]);

  if (!gain || !climb) return null;
  const L = climb.levelXp;
  const toLv = Math.floor(gain.toXp / L) + 1;
  const fromLv = Math.floor(gain.fromXp / L) + 1;
  const into = gain.toXp % L;
  const chestToken = gain.tokens.find((t) => t.t === "chest") as Extract<ClimbToken, { t: "chest" }> | undefined;
  const chestWaiting = chestToken && (chestToken.kind === "daily" ? climb.chest.ready : climb.streak.chests > 0);

  return (
    <section className="lb cx-after" aria-label="What this game gave you">
      <div className="cx-xp">
        <span className="cx-gain lb-num">+<CountUp to={gain.xp} /><small>XP</small></span>
        <div className="cx-meter">
          <Fill from={toLv > fromLv ? 0 : (gain.fromXp % L) / L} v={into / L} />
          <p>{toLv > fromLv ? `Level ${toLv} reached` : `Level ${toLv}, ${L - into} XP to level ${toLv + 1}`}</p>
        </div>
      </div>
      {gain.tokens.length > 0 && (
        <ul className="cx-tokens">
          {gain.tokens.map((t, i) => {
            const v = tokenView(t, climb.collection);
            if (!v) return null;
            return (
              <li key={i} className="cx-token" style={{ animationDelay: `${0.4 + i * 0.12}s` }}>
                <span className="ic">{v.art}</span>
                <div><b>{v.title}</b><small>{v.sub}</small></div>
              </li>
            );
          })}
        </ul>
      )}
      <div className="cx-afteracts">
        {chestWaiting && <button type="button" className="lb-btn main" onClick={() => setChest(chestToken!.kind)}>Open {chestToken!.kind === "streak" ? "streak" : "daily"} chest</button>}
        <button type="button" className="cx-link" onClick={() => { forgetMatch(); navigate("/missions"); }}>See missions</button>
      </div>
      {chest && <ChestSheet kind={chest} onClose={() => setChest(null)} />}
    </section>
  );
};

export default ClimbGain;
