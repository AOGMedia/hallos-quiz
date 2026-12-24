import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Sheet from "@/features/shared/Sheet";
import { sounds } from "@/features/face-off/sounds";
import { useHallosBalances, usePurchaseChuta } from "@/hooks/useChutaWallet";
import { formatMP, toAmount } from "@/lib/helpers/formatMP";
import { CP_TO_NGN, MIN_BUY, PACKS } from "@/data/walletData";
import { costInNaira, formatCash } from "./money";
import DoneSheet from "./DoneSheet";
import ClubAim, { aimOf, amountFor, clubReached } from "@/features/clubs/ClubAim";
import { clubById, type ClubId } from "@/features/clubs/model";
import { useMyClub, useRefreshMyClub } from "@/features/clubs/useClubs";

const TOP_UP_URL = "https://www.hallos.net/dashboard/wallet";

/** Buy Morgan Points from the Hallos naira wallet. `aim` opens it on the amount that reaches a club. */
const BuySheet = ({ balance, aim, onClose }: { balance: number; aim?: ClubId | null; onClose: () => void }) => {
  const [pack, setPack] = useState<number | null>(PACKS[1]);
  const [typed, setTyped] = useState("");
  const { data: club } = useMyClub();
  const refreshClub = useRefreshMyClub();

  // Opened to reach a club: start on exactly that amount, once, when the club is known.
  const aimed = useRef(false);
  useEffect(() => {
    // undefined: opened normally. null: reach whichever club is next (or the one being kept).
    if (aim === undefined || aimed.current || !club) return;
    const id = aimOf(club, aim);
    if (!id) return;
    aimed.current = true;
    setPack(null);
    setTyped(String(amountFor(club, id)));
  }, [aim, club]);
  const { mutate: buy, isPending, data: bought, error, reset } = usePurchaseChuta();
  const { ngn, usd } = useHallosBalances();
  const qc = useQueryClient();

  // Someone may top up in another tab and come back: never judge them on an old balance.
  useEffect(() => {
    const refresh = () => qc.invalidateQueries({ queryKey: ["hallos", "balance"] });
    refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [qc]);

  const mp = pack ?? (Number(typed) || 0);
  const cost = costInNaira(mp);
  const enough = mp >= MIN_BUY;
  // The server sends these as text ("1002.00").
  const inNaira = ngn.data?.balance?.availableBalance;
  const naira = inNaira === undefined ? undefined : toAmount(inNaira);
  const dollars = toAmount(usd.data?.balance?.availableBalance);
  const short = enough && naira !== undefined ? cost - naira : 0;

  const pick = (next: number | null) => {
    setPack(next);
    reset();
    sounds.hop();
  };

  const pay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!enough || short > 0 || isPending) return;
    buy({ amount: cost, currency: "NGN" }, {
      onSuccess: () => {
        sounds.win();
        qc.invalidateQueries({ queryKey: ["hallos", "balance"] });
        refreshClub();
      },
    });
  };

  if (bought) {
    const joined = clubReached(club, toAmount(bought.newBalance));
    return (
      <DoneSheet title={`+${formatMP(bought.chutaAmount)} MP`} onClose={onClose}>
        You now have {formatMP(bought.newBalance)} MP.{" "}
        {joined ? `You're in the ${clubById(joined).name} club. Your new look is on your picture.` : "Time to challenge someone."}
      </DoneSheet>
    );
  }

  return (
    <Sheet
      title="Buy Morgan Points"
      lead={`1 MP is ₦${CP_TO_NGN}. Paid from your Hallos wallet, and it lands here at once.`}
      locked={isPending}
      onClose={onClose}
    >
      <form onSubmit={pay}>
        <ClubAim
          wanted={aim}
          picked={mp}
          disabled={isPending}
          onPick={(n) => { setPack(null); setTyped(String(n)); reset(); sounds.hop(); }}
        />
        <div className="wal-packs" role="group" aria-label="How much to buy">
          {PACKS.map((n) => (
            <button type="button" key={n} aria-pressed={pack === n} disabled={isPending} onClick={() => pick(n)}>
              <b className="lb-num">{formatMP(n)}</b>
              <span>{formatCash(costInNaira(n), "NGN")}</span>
            </button>
          ))}
          <button type="button" aria-pressed={pack === null} disabled={isPending} onClick={() => pick(null)}>
            <b>Other</b>
            <span>You pick</span>
          </button>
        </div>

        {pack === null && (
          <label className="lb-field wal-amount">
            <input
              autoFocus
              inputMode="numeric"
              autoComplete="off"
              placeholder={`${MIN_BUY} or more`}
              aria-label="How many Morgan Points"
              value={typed}
              disabled={isPending}
              onChange={(e) => { setTyped(e.target.value.replace(/\D/g, "").slice(0, 7)); reset(); }}
            />
            <span>MP</span>
          </label>
        )}

        <p className={`sh-hint ${short > 0 ? "no" : ""}`} aria-live="polite">
          {!enough
            ? `The least you can buy is ${MIN_BUY} MP`
            : short > 0
            ? `You are ${formatCash(short, "NGN")} short. Top up your Hallos wallet first`
            : `You will have ${formatMP(balance + mp)} MP${clubReached(club, balance + mp) ? `, and join ${clubById(clubReached(club, balance + mp)!).name}` : ""}`}
        </p>

        <div className="wal-from">
          <span>
            Your Hallos wallet:{" "}
            {naira === undefined ? (ngn.isError ? "couldn't load it" : "checking...") : <b>{formatCash(naira, "NGN")}</b>}
            {dollars > 0 && <> and <b>{formatCash(dollars, "USD")}</b></>}
          </span>
          <a href={TOP_UP_URL} target="_blank" rel="noopener noreferrer">Top up</a>
        </div>

        {error && <p className="lb-oops wal-oops" role="alert">{(error as Error).message || "That didn't go through. Nothing was bought."}</p>}
        <button type="submit" className="lb-btn main lb-full" disabled={!enough || short > 0 || isPending}>
          {isPending ? "Paying..." : enough ? `Pay ${formatCash(cost, "NGN")}` : "Pay"}
        </button>
      </form>
    </Sheet>
  );
};

export default BuySheet;
