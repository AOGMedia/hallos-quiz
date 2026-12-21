import type { ChutaCurrency, ChutaTransaction, TransactionType } from "@/lib/api/chutaWallet";
import { CP_TO_NGN, MP_PER_USD, TX_LABELS, USD_TO_NGN, WITHDRAW_FEE } from "@/data/walletData";
import { toAmount } from "@/lib/helpers/formatMP";

export type HistoryFilter = TransactionType | "all";

export const FILTERS: { label: string; value: HistoryFilter }[] = [
  { label: "All", value: "all" },
  { label: "Wins", value: "match_win" },
  { label: "Matches", value: "match_wager" },
  { label: "Tournaments", value: "tournament_prize" },
  { label: "Bought", value: "purchase" },
  { label: "Withdrawn", value: "withdrawal" },
];

/** What a number of MP costs, in whole naira. */
export const costInNaira = (mp: number) => Math.ceil(mp * CP_TO_NGN);

/** The fee and what arrives, worked out the way the server does it. */
export function payout(mp: number, currency: ChutaCurrency) {
  const fee = Math.floor(mp * WITHDRAW_FEE);
  const usd = (mp - fee) / MP_PER_USD;
  return { fee, amount: currency === "NGN" ? usd * USD_TO_NGN : usd };
}

export const formatCash = (amount: number, currency: ChutaCurrency) =>
  currency === "NGN"
    ? `₦${amount.toLocaleString("en", { maximumFractionDigits: 2 })}`
    : `$${amount.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const labelOf = (type: string) => {
  const known = TX_LABELS[type as TransactionType];
  if (known) return known;
  if (type === "admin_adjustment") return "Changed by Hallos";
  const words = type.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** MP in and out. The sign says which way it went, whatever the kind. */
export function inAndOut(list: ChutaTransaction[]) {
  let into = 0;
  let out = 0;
  for (const t of list) {
    const n = toAmount(t.amount);
    if (n > 0) into += n;
    else out -= n;
  }
  return { into, out };
}

const dayName = (d: Date, now: Date) => {
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((start(now) - start(d)) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return d.toLocaleDateString("en-GB", {
    day: "numeric", month: "short", ...(d.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
};

/** Newest first, as the server sends them, split where the day changes. */
export function byDay(list: ChutaTransaction[], now = new Date()) {
  const days: { day: string; items: ChutaTransaction[] }[] = [];
  for (const t of list) {
    const day = dayName(new Date(t.createdAt), now);
    const last = days[days.length - 1];
    if (last?.day === day) last.items.push(t);
    else days.push({ day, items: [t] });
  }
  return days;
}

export const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" }).toLowerCase();
