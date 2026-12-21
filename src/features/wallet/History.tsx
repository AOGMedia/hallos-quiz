import { ArrowDown, ArrowUp, CornerDownLeft, Gift, Swords, Trophy, type LucideIcon } from "lucide-react";
import EmptyState from "@/features/lobby/EmptyState";
import { useChutaHistory } from "@/hooks/useChutaWallet";
import { formatMP, toAmount } from "@/lib/helpers/formatMP";
import type { ChutaTransaction } from "@/lib/api/chutaWallet";
import { FILTERS, byDay, labelOf, timeOf, type HistoryFilter } from "./money";
import { EmptyHistoryArt } from "./art";

const ICONS: Record<string, LucideIcon> = {
  initial_bonus: Gift,
  purchase: ArrowDown,
  withdrawal: ArrowUp,
  match_wager: Swords,
  match_win: Trophy,
  match_refund: CornerDownLeft,
  tournament_entry: Trophy,
  tournament_prize: Trophy,
  tournament_refund: CornerDownLeft,
};

const Row = ({ t, i }: { t: ChutaTransaction; i: number }) => {
  const amount = toAmount(t.amount);
  const up = amount > 0;
  const Icon = ICONS[t.type] ?? (up ? ArrowDown : ArrowUp);
  const won = t.type === "match_win" || t.type === "tournament_prize";
  return (
    <li className={`${up ? "up" : "out"} ${won ? "won" : ""}`} style={{ "--i": i } as React.CSSProperties}>
      <span className="k"><Icon className="w-5 h-5" aria-hidden="true" /></span>
      <span>
        <b className="lb-cut">{labelOf(t.type)}</b>
        <small>{timeOf(t.createdAt)}</small>
      </span>
      <span className="a">
        <b className="lb-num">{up ? "+" : "-"}{formatMP(Math.abs(amount))}</b>
        <small>{formatMP(t.balanceAfter)} left</small>
      </span>
    </li>
  );
};

/** Every move of your Morgan Points, newest first, by day. */
const History = ({ filter, onFilter }: { filter: HistoryFilter; onFilter: (f: HistoryFilter) => void }) => {
  const { items, isLoading, isError, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useChutaHistory(filter);
  let i = 0;

  return (
    <section aria-label="History">
      <div className="wal-hh">
        <h2>History</h2>
        <div className="lb-chips" role="group" aria-label="Show">
          {FILTERS.map((f) => (
            <button key={f.value} className="lb-chip" aria-pressed={filter === f.value} onClick={() => onFilter(f.value)}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="wal-tx" aria-busy="true" aria-label="Loading your history">
          {Array.from({ length: 5 }, (_, n) => <div key={n} className="wal-ghost" />)}
        </div>
      ) : isError && items.length === 0 ? (
        <EmptyState
          title="Your history didn't load"
          art={<EmptyHistoryArt />}
          action={<button className="lb-btn" onClick={() => refetch()}>Try again</button>}
        >
          Your Morgan Points are safe. Check your connection and try again.
        </EmptyState>
      ) : items.length === 0 ? (
        <EmptyState title={filter === "all" ? "Nothing here yet" : "None of these yet"} art={<EmptyHistoryArt />}>
          {filter === "all"
            ? "Buy Morgan Points or win a match, and every move shows up here."
            : "Pick another kind above to see the rest of your history."}
        </EmptyState>
      ) : (
        <>
          {byDay(items).map(({ day, items: list }) => (
            <div key={day}>
              <h3 className="wal-day">{day}</h3>
              <ul className="wal-tx">{list.map((t) => <Row key={t.id} t={t} i={i++} />)}</ul>
            </div>
          ))}
          {hasNextPage && (
            <div className="wal-more">
              <button className="lb-btn" disabled={isFetchingNextPage} onClick={() => fetchNextPage()}>
                {isFetchingNextPage ? "Loading..." : "Show more"}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
};

export default History;
