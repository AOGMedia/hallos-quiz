import type { PrizeDistribution, Tournament } from "@/lib/api/tournament";
import { formatMP, toAmount } from "@/lib/helpers/formatMP";

/** "2d 3h", "4h 12m", "12m 5s". Null once the moment has passed. */
export function timeLeft(ms: number): string | null {
  if (!Number.isFinite(ms) || ms <= 0) return null;
  const s = Math.floor(ms / 1000);
  const [d, h, m] = [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60)];
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m ${s % 60}s`;
}

/** "Fri 25 Dec, 7:30 pm" */
export const when = (at: string | Date) =>
  new Date(at).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });

/** 1st, 2nd, 3rd, 11th, 22nd */
export function ordinal(n: number): string {
  const tens = n % 100;
  const end = tens > 10 && tens < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th";
  return `${n}${end}`;
}

export const players = (n: number) => `${n} ${n === 1 ? "player" : "players"}`;

/** What first, second and third take. Rounded down, as the server pays it. */
export const prizes = (pool: unknown, split: PrizeDistribution) =>
  [split.first, split.second, split.third].map((percent) => ({ percent, amount: Math.floor((toAmount(pool) * percent) / 100) }));

/** Best first, with places filled in for older rounds that were saved without them. A free pass has none, and goes last. */
export function placed<T extends { rank: number | null; score: number; bye?: boolean }>(results: T[]): T[] {
  return [...results]
    .sort((a, b) => Number(!!a.bye) - Number(!!b.bye) || (a.rank ?? Infinity) - (b.rank ?? Infinity) || b.score - a.score)
    .map((r, i) => ({ ...r, rank: r.bye ? null : r.rank ?? i + 1 }));
}

/** Milliseconds between the first and last answer, as "42.1s" or "1m 5s". */
export function spent(ms: number | null | undefined): string | null {
  if (ms == null || !Number.isFinite(Number(ms))) return null;
  const s = Number(ms) / 1000;
  return s < 60 ? `${s.toFixed(1)}s` : `${Math.floor(s / 60)}m ${Math.floor(s % 60)}s`;
}

/** The round being played. The server only moves its counter on when a round ends, so round 1 reads as 0. */
export const roundNow = (t: { currentRound?: number; totalRounds?: number | null }) =>
  Math.min(Math.max(1, t.currentRound ?? 0), t.totalRounds || Infinity);

/** Nobody in yet is still a pool of 0 MP. Only free ones are for fun. */
export const poolText = (pool: unknown, fee: unknown) => (toAmount(pool) > 0 || toAmount(fee) > 0 ? `${formatMP(pool)} MP` : "For fun");
export const feeText = (fee: unknown) => (toAmount(fee) > 0 ? `${formatMP(fee)} MP` : "Free");

export const isFull = (t: Pick<Tournament, "maxParticipants" | "currentParticipants">) =>
  t.maxParticipants != null && t.currentParticipants >= t.maxParticipants;
/** The server stops taking players at the deadline, a little before the start. */
export const isClosed = (t: Pick<Tournament, "registrationDeadline">) => new Date(t.registrationDeadline).getTime() <= Date.now();
/** How many more have to join for it to go ahead. */
export const stillNeeded = (t: Pick<Tournament, "minParticipants" | "currentParticipants">) =>
  Math.max(0, (t.minParticipants ?? 0) - t.currentParticipants);

/** The one worth showing first: the biggest pool there is still room in. */
export const pickHero = (list: Tournament[]): Tournament | undefined =>
  list
    .filter((t) => t.status === "open" && !isFull(t) && !isClosed(t))
    .sort((a, b) => toAmount(b.prizePool) - toAmount(a.prizePool) || +new Date(a.startTime) - +new Date(b.startTime))[0];
