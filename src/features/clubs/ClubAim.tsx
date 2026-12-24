import { MIN_BUY } from "@/data/walletData";
import type { MyClub } from "@/lib/api/clubs";
import { ClubMark } from "./art";
import { clubById, fmt, ladderOf, rankOf, type ClubId } from "./model";
import { useMyClub } from "./useClubs";
import "./clubs.css";

/** The club a total of MP would put you in, if it's higher than yours now. */
export const clubReached = (me: MyClub | undefined, total: number): ClubId | null => {
  if (!me) return null;
  const top = [...ladderOf(me)].reverse().find((c) => total >= c.at)?.id ?? null;
  return rankOf(top) > rankOf(me.club) ? top : null;
};

/** The club the Buy window offers to reach: the one you might lose first, else the next one up. */
export const aimOf = (me: MyClub | undefined, wanted?: ClubId | null): ClubId | null => {
  if (!me) return null;
  if (wanted && (rankOf(wanted) > rankOf(me.club) || (wanted === me.club && me.grace))) return wanted;
  if (me.grace && me.club) return me.club;
  return me.next?.id ?? null;
};

/** How much to buy to reach a club, never under the least you can buy. */
export const amountFor = (me: MyClub, id: ClubId) =>
  Math.max(MIN_BUY, Math.ceil((ladderOf(me).find((c) => c.id === id)?.at ?? 0) - me.balance));

/**
 * One line above the packs in Buy: "Reach Elite, 1,240 MP". Tapping it fills
 * in that amount. Shows nothing while clubs load, or if they can't load.
 */
const ClubAim = ({ wanted, picked, onPick, disabled }: { wanted?: ClubId | null; picked: number; onPick: (mp: number) => void; disabled?: boolean }) => {
  const { data: me } = useMyClub();
  const id = aimOf(me, wanted);
  if (!me || !id) return null;
  const mp = amountFor(me, id);
  const keep = id === me.club && !!me.grace;
  return (
    <button type="button" className="cl-aim" aria-pressed={picked === mp} disabled={disabled} onClick={() => onPick(mp)}>
      <ClubMark id={id} size={40} />
      <span><b>{keep ? `Keep ${clubById(id).name}` : `Reach ${clubById(id).name}`}</b><small>{keep ? "Get back above the line in time" : "Exactly what you need to join"}</small></span>
      <span className="n lb-num">{fmt(mp)} MP</span>
    </button>
  );
};

export default ClubAim;
