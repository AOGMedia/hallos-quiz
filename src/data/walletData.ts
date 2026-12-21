import type { TransactionType } from "@/lib/api/chutaWallet";

/** What each kind of transaction is called in the wallet. */
export const TX_LABELS: Record<TransactionType, string> = {
  initial_bonus:     "Welcome bonus",
  purchase:          "Bought MP",
  withdrawal:        "Withdrew to Hallos wallet",
  match_wager:       "Put on a match",
  match_win:         "Won a match",
  match_refund:      "Match refunded",
  tournament_entry:  "Tournament entry",
  tournament_prize:  "Tournament prize",
  tournament_refund: "Tournament refunded",
};

/** These mirror the server's rules (quizWalletService); it has the final say. */
export const CP_TO_NGN = 14;
export const MP_PER_USD = 100;
export const USD_TO_NGN = 1400;
export const MIN_BUY = 100;
export const MIN_WITHDRAW = 1000;
export const WITHDRAW_FEE = 0.1;

/** Ready-made amounts to buy, in MP. */
export const PACKS = [100, 357, 714, 1785, 3571];
