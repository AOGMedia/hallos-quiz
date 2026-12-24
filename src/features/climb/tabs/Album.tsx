import { useState } from "react";
import Sheet from "@/features/shared/Sheet";
import type { ClimbCollection } from "@/lib/api/climb";
import CardTile from "../CardTile";
import { RARITY_INK, cardName } from "../cards";
import { Seg } from "../ui";

const SLOT_WORD: Record<string, string> = { title: "title", frame: "frame" };

/** Your card album: four sets, three copies of a card make it Gold. */
const Album = ({ col }: { col: ClimbCollection }) => {
  const [open, setOpen] = useState<string | null>(null);
  const owned = col.cards.filter((c) => c.copies > 0).length;
  const card = open ? col.cards.find((c) => c.id === open) : null;

  return (
    <>
      <div className="lb-head cx-albumhead"><h2>{owned} of {col.cards.length} cards</h2><p>Tap a card to see it. {col.goldAt} copies make a Gold edition.</p></div>
      {col.sets.map((set) => (
        <section key={set.id} className="cx-set" aria-label={set.name}>
          <div className="lb-head" style={{ marginBottom: 8 }}>
            <h2 style={{ fontSize: 21 }}>{set.name}</h2>
            <p>{set.done ? `Complete. The ${set.reward.name} ${SLOT_WORD[set.reward.slot] ?? "item"} is yours.` : `${set.owned} of ${set.of}. Finish it for the ${set.reward.name} ${SLOT_WORD[set.reward.slot] ?? "item"}.`}</p>
          </div>
          <div style={{ maxWidth: 260, marginBottom: 14 }}><Seg n={set.owned} of={set.of} tone="#b794ff" /></div>
          <div className="cx-cards">
            {col.cards.filter((c) => c.set === set.id).map((c) => (
              <CardTile key={c.id} id={c.id} rarity={c.rarity} copies={c.copies} goldAt={col.goldAt} onOpen={() => setOpen(c.id)} />
            ))}
          </div>
        </section>
      ))}
      {card && (
        <Sheet title={`${cardName(card.id)} card`} onClose={() => setOpen(null)}>
          <div className="cx-zoom">
            <CardTile id={card.id} rarity={card.rarity} copies={card.copies} goldAt={col.goldAt} />
            <div>
              <p className="cx-kick" style={{ color: RARITY_INK[card.rarity] }}>{card.rarity}</p>
              <h2>{cardName(card.id)}</h2>
              <dl className="lb-terms cx-terms">
                <div><dt>How to get it</dt><dd>{card.how}</dd></div>
                <div><dt>Copies</dt><dd>{card.copies >= col.goldAt ? "Gold edition" : `${card.copies} of ${col.goldAt} for Gold`}</dd></div>
              </dl>
              <div className="lb-acts"><button type="button" className="lb-btn main" onClick={() => setOpen(null)}>Done</button></div>
            </div>
          </div>
        </Sheet>
      )}
    </>
  );
};

export default Album;
