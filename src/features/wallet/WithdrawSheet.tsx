import { useState } from "react";
import Sheet from "@/features/shared/Sheet";
import { sounds } from "@/features/face-off/sounds";
import { useWithdrawChuta } from "@/hooks/useChutaWallet";
import { formatMP, toAmount } from "@/lib/helpers/formatMP";
import { MIN_WITHDRAW, WITHDRAW_FEE } from "@/data/walletData";
import type { ChutaCurrency } from "@/lib/api/chutaWallet";
import { formatCash, payout } from "./money";
import DoneSheet from "./DoneSheet";

const CURRENCIES: { id: ChutaCurrency; label: string }[] = [
  { id: "NGN", label: "Naira" },
  { id: "USD", label: "US dollars" },
];

/** Move Morgan Points back to the Hallos wallet. */
const WithdrawSheet = ({ balance, onClose }: { balance: number; onClose: () => void }) => {
  const [typed, setTyped] = useState("");
  const [currency, setCurrency] = useState<ChutaCurrency>("NGN");
  const { mutate: withdraw, isPending, data: done, error, reset } = useWithdrawChuta();

  if (done) {
    return (
      <DoneSheet title={formatCash(toAmount(done.amount), done.currency)} onClose={onClose}>
        It is in your Hallos wallet now. You have {formatMP(done.newBalance)} MP left here.
      </DoneSheet>
    );
  }

  const least = formatMP(MIN_WITHDRAW);
  if (balance < MIN_WITHDRAW) {
    return (
      <Sheet title="Withdraw" lead={`You can move Morgan Points to your Hallos wallet once you have ${least}.`} onClose={onClose}>
        <div className="wal-goal" aria-hidden="true"><b style={{ width: `${(balance / MIN_WITHDRAW) * 100}%` }} /></div>
        <p className="sh-hint">You have {formatMP(balance)} MP. {formatMP(MIN_WITHDRAW - balance)} to go.</p>
        <button className="lb-btn main lb-full" onClick={onClose}>Got it</button>
      </Sheet>
    );
  }

  const mp = Number(typed) || 0;
  const ok = mp >= MIN_WITHDRAW && mp <= balance;
  const { fee, amount } = payout(mp, currency);
  const change = (value: string) => {
    setTyped(value);
    reset();
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ok || isPending) return;
    withdraw({ chutaAmount: mp, currency }, { onSuccess: () => sounds.win() });
  };

  return (
    <Sheet
      title="Withdraw"
      lead={`Move Morgan Points to your Hallos wallet. At least ${least} MP, and a ${WITHDRAW_FEE * 100}% fee comes off.`}
      locked={isPending}
      onClose={onClose}
    >
      <form onSubmit={submit}>
        <h3><label htmlFor="wal-out">How much?</label></h3>
        <div className="lb-field wal-amount">
          <input
            id="wal-out"
            inputMode="numeric"
            autoComplete="off"
            placeholder={`${least} or more`}
            aria-describedby="wal-out-hint"
            value={typed}
            disabled={isPending}
            onChange={(e) => change(e.target.value.replace(/\D/g, "").slice(0, 7))}
          />
          <span>MP</span>
          <button type="button" className="lb-chip" disabled={isPending} onClick={() => change(String(Math.floor(balance)))}>All</button>
        </div>
        <p id="wal-out-hint" className={`sh-hint ${mp > 0 && !ok ? "no" : ""}`} aria-live="polite">
          {mp > balance
            ? `That is more than you have (${formatMP(balance)} MP)`
            : mp > 0 && mp < MIN_WITHDRAW
            ? `The least you can withdraw is ${least} MP`
            : `You have ${formatMP(balance)} MP`}
        </p>

        <h3>Get it in</h3>
        <div className="wal-pair" role="group" aria-label="Get it in">
          {CURRENCIES.map((c) => (
            <button type="button" key={c.id} aria-pressed={currency === c.id} disabled={isPending} onClick={() => { setCurrency(c.id); reset(); }}>
              {c.label}
            </button>
          ))}
        </div>

        {ok && (
          <dl className="wal-sum">
            <div><dt>Fee, {WITHDRAW_FEE * 100}%</dt><dd>-{formatMP(fee)} MP</dd></div>
            <div className="get"><dt>You get</dt><dd className="lb-num">{formatCash(amount, currency)}</dd></div>
          </dl>
        )}

        {error && <p className="lb-oops wal-oops" role="alert">{(error as Error).message || "That didn't go through. Nothing was withdrawn."}</p>}
        <button type="submit" className="lb-btn main lb-full" disabled={!ok || isPending}>
          {isPending ? "Withdrawing..." : ok ? `Withdraw ${formatMP(mp)} MP` : "Withdraw"}
        </button>
      </form>
    </Sheet>
  );
};

export default WithdrawSheet;
