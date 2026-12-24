import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { isClub, type ClubId } from "@/features/clubs/model";
import BuySheet from "@/features/wallet/BuySheet";
import WithdrawSheet from "@/features/wallet/WithdrawSheet";
import History from "@/features/wallet/History";
import { CoinStacks } from "@/features/wallet/art";
import { formatCash, inAndOut, type HistoryFilter } from "@/features/wallet/money";
import { useChutaBalance, useChutaHistory } from "@/hooks/useChutaWallet";
import { useChutaWalletStore } from "@/store/chutaWalletStore";
import { formatMP, toAmount } from "@/lib/helpers/formatMP";
import { CP_TO_NGN } from "@/data/walletData";
import "@/features/lobby/lobby.css";
import "@/features/shared/shared.css";
import "@/features/wallet/wallet.css";

const ChutaWallet = () => {
  // "?reach=elite" (from a club button or notification) opens Buy on that club's amount.
  const [params, setParams] = useSearchParams();
  const reach = params.get("reach");
  const [aim] = useState<ClubId | null | undefined>(() => (reach ? (isClub(reach) ? reach : null) : undefined));
  const [open, setOpen] = useState<"buy" | "withdraw" | null>(() => (reach ? "buy" : null));
  const [filter, setFilter] = useState<HistoryFilter>("all");

  // The store has the live value (buying and withdrawing update it); the query seeds it.
  const { isLoading, isError, refetch } = useChutaBalance();
  const balance = toAmount(useChutaWalletStore((s) => s.balance));

  const latest = useChutaHistory("all").firstPage;
  const { into, out } = inAndOut(latest);
  const close = () => {
    setOpen(null);
    if (params.has("reach")) setParams({}, { replace: true });
  };

  return (
    <main className="lb lb-main wal">
      <div className="lb-in">
        <div className="pg-title"><h1>Morgan Wallet</h1><p>Your Morgan Points</p></div>

        <section className="wal-bal" aria-label="Your balance">
          <div className="in">
            <p>You have</p>
            <p className={`n lb-num ${isLoading ? "wait" : ""}`} aria-busy={isLoading}>
              {isLoading ? "..." : formatMP(balance)}<small>MP</small>
            </p>
            {isError ? (
              <p className="worth">Couldn't check just now. <button onClick={() => refetch()}>Try again</button></p>
            ) : (
              <p className="worth">{isLoading ? "Checking" : `Worth ${formatCash(balance * CP_TO_NGN, "NGN")}`}</p>
            )}
            <div className="acts">
              <button className="lb-btn main" onClick={() => setOpen("buy")}>Buy MP</button>
              <button className="lb-btn" disabled={isLoading} onClick={() => setOpen("withdraw")}>Withdraw</button>
            </div>
          </div>
          <div className="art"><CoinStacks /></div>
        </section>

        {latest.length > 0 && (
          <section className="wal-flow" aria-label="In and out">
            <div className="up"><b className="lb-num">+{formatMP(into)}</b><span>MP in</span></div>
            <div><b className="lb-num">{out > 0 ? "-" : ""}{formatMP(out)}</b><span>MP out</span></div>
            <p>{latest.length === 1 ? "From your latest transaction" : `From your latest ${latest.length} transactions`}</p>
          </section>
        )}

        <History filter={filter} onFilter={setFilter} />
      </div>

      {open === "buy" && <BuySheet balance={balance} aim={aim} onClose={close} />}
      {open === "withdraw" && <WithdrawSheet balance={balance} onClose={close} />}
    </main>
  );
};

export default ChutaWallet;
