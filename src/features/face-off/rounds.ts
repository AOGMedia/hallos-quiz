/**
 * The plain rules of a head-to-head game, with no React and no socket: what is
 * known about each question, totals, and the one sentence shown under the answers.
 */

export interface Side {
  /** The option's letter, null when time ran out, undefined when we haven't been told. */
  answer?: string | null;
  correct?: boolean;
  seconds?: number | null;
  points?: number;
}

export interface Round {
  /** Mine is filled in at once; `correctAnswer` arrives with the server's reply. */
  mine?: Side;
  theirs?: Side;
  correctAnswer?: string;
}

export type Log = Record<string, Round>;

export const letter = (answer: string) => answer.toUpperCase();
export const asAnswer = (raw: string | undefined) => (raw === undefined ? undefined : raw === "timeout" ? null : raw);
export const formatSeconds = (s: number) => `${s.toFixed(1)}s`;

/** Adds what we just learned about one side, keeping what we already knew. */
export function learn(log: Log, id: string, who: "mine" | "theirs", side: Side, correctAnswer?: string): Log {
  const known = Object.fromEntries(Object.entries(side).filter(([, v]) => v !== undefined));
  const round = log[id] ?? {};
  return { ...log, [id]: { ...round, [who]: { ...round[who], ...known }, ...(correctAnswer ? { correctAnswer } : {}) } };
}

/** Drops my pick on one question (the server couldn't save it), keeping what we know of theirs. */
export function forget(log: Log, id: string): Log {
  const round = log[id];
  if (!round?.mine) return log;
  const { mine: _lost, ...rest } = round;
  return { ...log, [id]: rest };
}

const sum = (rounds: Round[], who: "mine" | "theirs") => rounds.reduce((n, r) => n + (r[who]?.points ?? 0), 0);

/** Who leads after these rounds: 1 me, -1 them, 0 level, null when part of the story is missing. */
function leader(rounds: Round[]): number | null {
  if (rounds.some((r) => r.mine?.points === undefined || r.theirs?.points === undefined)) return null;
  return Math.sign(sum(rounds, "mine") - sum(rounds, "theirs"));
}

interface Moment {
  name: string;
  inTurns: boolean;
  /** They still have the last question to finish (after a refresh mid-turn). */
  locked: boolean;
  answered: boolean;
  revealed: boolean;
  /** Every round so far, this one last. */
  rounds: Round[];
}

export function commentary({ name, inTurns, locked, answered, revealed, rounds }: Moment): string {
  const now = rounds[rounds.length - 1] ?? {};
  const { mine, theirs } = now;
  if (!answered) {
    if (locked) return `${name} is finishing the last question`;
    if (inTurns) return "Your turn";
    return theirs ? `${name} has answered. Your turn` : "Pick your answer";
  }
  if (!revealed) {
    if (!inTurns) return "Checking";
    if (theirs?.answer) return `${name} picks ${letter(theirs.answer)}`;
    if (theirs?.answer === null) return `${name} ran out of time`;
    return mine?.answer === null ? `Time's up. ${name} to answer` : `${name} is choosing`;
  }

  const answer = now.correctAnswer ? `The answer is ${letter(now.correctAnswer)}` : "";
  if (theirs?.correct === undefined) return mine?.correct ? "You got it" : answer;

  const before = rounds.length > 1 ? leader(rounds.slice(0, -1)) : null;
  const after = leader(rounds);
  if (before !== null && after && after !== before) return after > 0 ? "You take the lead" : `${name} takes the lead`;
  const streak = rounds.length - 1 - rounds.map((r) => !!r.mine?.correct).lastIndexOf(false);
  if (streak > 2) return `${streak} in a row`;
  if (mine?.correct) return theirs.correct ? "You both got it" : `Yours. ${name} missed it`;
  return theirs.correct ? `${name} got that one` : `Nobody got it. ${answer}`;
}

/** A side's answering time over the whole game, or null if any of it is missing. */
export function totalSeconds(log: Log, ids: string[], who: "mine" | "theirs"): number | null {
  let total = 0;
  for (const id of ids) {
    const s = log[id]?.[who]?.seconds;
    if (typeof s !== "number") return null;
    total += s;
  }
  return ids.length ? total : null;
}

export interface Outcome {
  name: string;
  won: boolean;
  scores: [number, number];
  seconds: [number | null, number | null];
  right: [number, number] | null;
  questions: number;
  leftEarly?: "me" | "them";
}

/** Why the game ended the way it did, in one sentence. */
export function explain({ name, won, scores, seconds, right, questions, leftEarly }: Outcome): string {
  if (leftEarly === "me") return `You left the game, so ${name} takes this one.`;
  if (leftEarly === "them") return `${name} left the game, so you win this one.`;
  const [mine, theirs] = seconds;
  if (scores[0] === scores[1] && mine !== null && theirs !== null && mine !== theirs && won === mine < theirs) {
    const gap = Math.abs(mine - theirs);
    return `Same score, so the faster player wins. ${won ? "You were" : `${name} was`} ${gap < 0.1 ? `${gap.toFixed(3)}s` : formatSeconds(gap)} quicker.`;
  }
  return right ? `You got ${right[0]} of ${questions} right. ${name} got ${right[1]}.` : "";
}
