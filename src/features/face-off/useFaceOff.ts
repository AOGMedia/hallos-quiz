import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getMatch } from "@/lib/api/lobby";
import { getMyUserId } from "@/lib/auth/currentUser";
import { joinMatch, submitAnswer } from "@/lib/socket/emitters";
import type { AnswerRecordedPayload, MatchEndedPayload, OpponentProgressPayload } from "@/lib/socket/events";
import { getSocket, onConnectionChange } from "@/lib/socket/socket";
import { isOver, readLog, saveLog, saveResult, type StoredMatch } from "./match";
import { asAnswer, forget, learn, type Log } from "./rounds";

export const QUESTION_SECONDS = 10;
/** How long the answer stays up in a person-vs-person game. The server counts on this (services/answerTime.js). */
const REVEAL_MS = 2000;
/** In turns: the AI's pick is seen landing before the colours show. */
const LAND_MS = 650;
/** In turns the AI has a short clock of its own (the server keeps to it: quizBots brain/pacing.js TURN_CLOCK_MS). */
export const AI_TURN_SECONDS = 5;
/** The AI's pick should be in by now: ask the server where it is, rather than leaving it behind. */
const CHECK_AFTER_MS = 7000;
/** Never trapped: if even the server can't say, the game goes on (the server settles it at the end). */
const GIVE_UP_MS = 45000;
const POLL_MS = 3000;
const POLL_MAX = 60;
/** The server couldn't save an answer: the player picks again. After this many on one question the clock stops forcing a timeout. */
const SAVE_TRIES = 3;
/** Picking again after the time ran out: long enough to read the message and choose. */
const AGAIN_SECONDS = 3;

interface ServerSide {
  userId: number;
  score?: number;
  answers?: unknown[];
  answerTimes?: number[];
  status?: string;
}
const timeOf = (p?: ServerSide) =>
  p?.answerTimes?.length && p.answerTimes.length === p.answers?.length ? p.answerTimes.reduce((a, b) => a + b, 0) : null;

/**
 * One head-to-head game, against a person or an AI player.
 *
 * Person vs person: both play the same questions at once, each at their own pace.
 * Against an AI (`turns`): the player answers, then the AI takes its turn while
 * the player watches, then both picks are shown together.
 *
 * Everything that happens on a question goes into `log`; the screens only read it.
 */
export function useFaceOff(match: StoredMatch) {
  const { matchId } = match;
  const questions = useMemo(() => match.questions ?? [], [match]);
  const total = questions.length;
  const myId = useMemo(getMyUserId, []);
  const turns = match.ai?.turns;
  // A way to play against an AI player can have its own clock (Speed round, the boss: 5 seconds).
  // Games between people can have one too (modules/gameTypes on the server).
  const mode = match.ai?.mode ?? match.mode;
  const clock = mode?.clock && mode.clock > 0 ? mode.clock : QUESTION_SECONDS;
  // Sudden death ends at the first question only one player gets right, so it can end before the last one.
  const endsEarly = mode?.id === "sudden";
  const saved = isOver() ? match.finalScores : undefined;

  const [phase, setPhase] = useState<"intro" | "playing" | "results">(saved ? "results" : "intro");
  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [timeLeft, setTimeLeft] = useState(clock);
  const [log, setLog] = useState<Log>(() => readLog(matchId));
  const [myScore, setMyScore] = useState(saved?.p1 ?? 0);
  const [theirScore, setTheirScore] = useState(saved?.p2 ?? 0);
  const [theirCount, setTheirCount] = useState(0);
  const [winnerId, setWinnerId] = useState<number | null>(saved?.winnerId ?? null);
  const [seconds, setSeconds] = useState<[number | null, number | null]>(saved?.seconds ?? [null, null]);
  const [leftEarly, setLeftEarly] = useState<"me" | "them" | undefined>(saved?.leftEarly);
  const [offline, setOffline] = useState(false);
  const [skipWait, setSkipWait] = useState(-1);
  // The server refused my last answer: "again" to pick again, "stuck" after several tries.
  const [saveFailed, setSaveFailed] = useState<null | "again" | "stuck">(null);

  const question = questions[index];
  const round = question ? log[question.id] : undefined;
  const shownAt = useRef(Date.now());
  const done = useRef(new Set<string>());
  // The server has ended the game while this question's answer is still to be shown.
  const over = useRef(false);
  const here = useRef({ index, answered });
  here.current = { index, answered };
  // The answer sent and not yet confirmed, and the seconds that were left when it was picked.
  const pending = useRef<{ id: string; left: number } | null>(null);
  const failures = useRef(new Map<string, number>());
  const resumeFrom = useRef<number | null>(null);

  useEffect(() => saveLog(matchId, log), [matchId, log]);
  useEffect(() => onConnectionChange((connected) => setOffline(!connected)), []);

  // ── What the server tells us, from the first moment ──────────────────────
  useEffect(() => {
    joinMatch(matchId);
    const socket = getSocket();

    const onRecorded = (d: AnswerRecordedPayload) => {
      if (pending.current?.id === d.questionId) {
        pending.current = null;
        setSaveFailed(null);
      }
      const correct = d.correct ?? d.isCorrect ?? false;
      const points = d.pointsEarned ?? 0;
      setMyScore((s) => s + points);
      setLog((was) => {
        const now = learn(was, d.questionId, "mine", { correct, points, seconds: d.answerSeconds }, d.correctAnswer);
        const o = d.opponentAnswer;
        return o ? learn(now, d.questionId, "theirs", { answer: asAnswer(o.answer), correct: o.correct, seconds: o.answerSeconds ?? undefined }) : now;
      });
    };

    const onProgress = (d: OpponentProgressPayload) => {
      // Sent to the whole room, so our own answers come back too.
      if (myId !== null && Number(d.userId) === myId) return;
      if (typeof d.score === "number") setTheirScore(d.score);
      if (typeof d.answersCount === "number") setTheirCount((n) => Math.max(n, d.answersCount!));
      if (d.questionId) {
        setLog((was) => learn(was, d.questionId!, "theirs", { correct: d.correct, points: d.pointsEarned, seconds: d.answerSeconds, answer: asAnswer(d.answer) }));
      }
    };

    const onEnded = (d: MatchEndedPayload) => {
      const iAmFirst = d.player1UserId != null && myId !== null ? Number(d.player1UserId) === myId : match.challengerId === undefined || Number(match.challengerId) === myId;
      const [mine, theirs] = iAmFirst ? [d.player1Score ?? 0, d.player2Score ?? 0] : [d.player2Score ?? 0, d.player1Score ?? 0];
      const winner = d.winnerId != null ? Number(d.winnerId) : null;
      const theirId = match.player2?.userId;
      const times: [number | null, number | null] = [d.scores?.[String(myId)]?.answerSeconds ?? null, d.scores?.[String(theirId)]?.answerSeconds ?? null];
      const left = d.reason === "forfeit" ? (winner === myId ? "them" : "me") : undefined;
      setMyScore(mine);
      setTheirScore(theirs);
      setWinnerId(winner);
      setSeconds(times);
      setLeftEarly(left);
      saveResult({ p1: mine, p2: theirs, winnerId: winner, seconds: times, leftEarly: left });
      // On the last question, let its answer be seen first; `next` moves on.
      const { index: i, answered: a } = here.current;
      // Sudden death ends early on purpose: show the deciding answer first, then the results.
      if (left || !a || (i < total - 1 && !endsEarly)) setPhase("results");
      else over.current = true;
    };

    const onDisconnect = (reason: string) => {
      if (reason === "io server disconnect") setPhase((p) => (p === "playing" ? "results" : p));
    };
    // The server couldn't take my answer. Tell the player and let them pick again,
    // rather than waiting on an answer the server never got.
    const onError = (e: { code?: string; message?: string; questionId?: string }) => {
      console.error("[FaceOff] socket error:", e?.message);
      if (e?.code !== "SUBMIT_ANSWER_ERROR" && e?.code !== "RATE_LIMIT_EXCEEDED") return;
      const sent = pending.current;
      if (!sent || (e.questionId && e.questionId !== sent.id)) return;
      pending.current = null;
      const message = String(e.message ?? "");
      if (/already answered/i.test(message)) return; // the server has it
      if (/not active|not found/i.test(message)) return setPhase((p) => (p === "playing" ? "results" : p)); // the game is over
      if (questions[here.current.index]?.id !== sent.id) return; // already moved on
      const tries = (failures.current.get(sent.id) ?? 0) + 1;
      failures.current.set(sent.id, tries);
      done.current.delete(sent.id);
      resumeFrom.current = tries >= SAVE_TRIES ? 0 : Math.max(AGAIN_SECONDS, Math.ceil(sent.left));
      setLog((was) => forget(was, sent.id));
      setAnswered(false);
      setSaveFailed(tries >= SAVE_TRIES ? "stuck" : "again");
    };

    const handlers = [
      ["answer_recorded", onRecorded], ["opponent_progress", onProgress], ["match_ended", onEnded],
      ["disconnect", onDisconnect], ["error", onError],
    ] as const;
    handlers.forEach(([event, fn]) => socket.on(event, fn as never));
    return () => handlers.forEach(([event, fn]) => socket.off(event, fn as never));
  }, [matchId]); // eslint-disable-line react-hooks/exhaustive-deps

  // A refresh in the middle of a game in turns, or coming back to a tournament match, carries on where both sides are.
  useEffect(() => {
    if ((!turns && !match.tournamentId) || isOver()) return;
    getMatch(matchId).then(({ match: m }) => {
      const sides = (m?.participants ?? []) as ServerSide[];
      const me = sides.find((s) => Number(s.userId) === myId);
      const ai = sides.find((s) => Number(s.userId) !== myId);
      const mine = me?.answers?.length ?? 0;
      if (mine === 0) return;
      // Sudden death may have ended before the last question.
      if (endsEarly && m?.status && m.status !== "active") return setPhase("results");
      setMyScore(me?.score ?? 0);
      setTheirScore(ai?.score ?? 0);
      setTheirCount((n) => Math.max(n, ai?.answers?.length ?? 0));
      if (mine >= total) setPhase("results");
      else setIndex(mine);
    }).catch(() => { /* a new game plays on regardless */ });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── One question ─────────────────────────────────────────────────────────
  const theirTurn = !!turns && theirCount < index + (answered ? 1 : 0) && skipWait !== index;
  const locked = theirTurn && !answered;

  const next = useCallback(() => {
    if (over.current || index >= total - 1) return setPhase("results");
    setIndex(index + 1);
    setSaveFailed(null);
    setAnswered(false);
    setRevealed(false);
    setTimeLeft(clock);
  }, [index, total, clock]);

  const answer = useCallback((value: string | null) => {
    if (phase !== "playing" || !question || locked || done.current.has(question.id)) return;
    done.current.add(question.id);
    const took = value === null ? clock : Math.min(clock, (Date.now() - shownAt.current) / 1000);
    setAnswered(true);
    setSaveFailed((f) => (f === "stuck" ? f : null));
    pending.current = { id: question.id, left: clock - took };
    setLog((was) => learn(was, question.id, "mine", { answer: value, seconds: took }));
    submitAnswer({ matchId, questionId: question.id, answer: value ?? "timeout", timeInSeconds: Math.floor(took), answerSeconds: took });
  }, [phase, question, locked, matchId, clock]);

  const answerRef = useRef(answer);
  answerRef.current = answer;
  useEffect(() => {
    if (phase !== "playing" || answered || locked) return;
    // Picking again after the server lost the answer: carry on from where the clock was.
    // 0 means it has failed too often: no clock, so it can't send timeouts in a loop.
    const from = resumeFrom.current ?? clock;
    resumeFrom.current = null;
    shownAt.current = Date.now() - (clock - from) * 1000;
    setTimeLeft(from);
    if (from <= 0) return;
    let left = from;
    const timer = setInterval(() => {
      left -= 1;
      setTimeLeft(left);
      if (left <= 0) {
        clearInterval(timer);
        answerRef.current(null);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [phase, index, answered, locked, clock]);

  // The AI's turn clock, counted down while the player watches it choose.
  const aiChoosing = theirTurn && answered;
  const [theirLeft, setTheirLeft] = useState(AI_TURN_SECONDS);
  useEffect(() => {
    if (phase !== "playing" || !aiChoosing) return;
    let left = AI_TURN_SECONDS;
    setTheirLeft(left);
    const timer = setInterval(() => {
      left = Math.max(0, left - 1);
      setTheirLeft(left);
      if (left === 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [phase, aiChoosing, index]);

  // The AI's pick is late (a lost message, a slow moment): ask the server instead
  // of moving on without it, so the two sides never drift apart.
  useEffect(() => {
    if (phase !== "playing" || !theirTurn) return;
    const began = Date.now();
    let open = true;
    let timer: ReturnType<typeof setTimeout>;
    const check = () => {
      getMatch(matchId)
        .then(({ match: m }) => {
          if (!open || !m) return;
          if (m.status && m.status !== "active") return setPhase("results");
          const them = ((m.participants ?? []) as ServerSide[]).find((p) => Number(p.userId) !== myId);
          if (them) {
            setTheirScore(them.score ?? 0);
            setTheirCount((n) => Math.max(n, them.answers?.length ?? 0));
          }
        })
        .catch(() => { /* asked again below */ })
        .finally(() => {
          if (!open) return;
          if (Date.now() - began >= GIVE_UP_MS) setSkipWait(index);
          else timer = setTimeout(check, POLL_MS);
        });
    };
    timer = setTimeout(check, CHECK_AFTER_MS);
    return () => {
      open = false;
      clearTimeout(timer);
    };
  }, [phase, theirTurn, index, matchId, myId]);

  // Person vs person: the answer shows as soon as the server replies, and the game moves on after 2 seconds.
  // In turns: both wait for the AI's pick.
  const ready = answered && !theirTurn;
  useEffect(() => {
    if (!ready || phase !== "playing") return;
    const timer = setTimeout(next, turns ? turns.revealMs : REVEAL_MS);
    return () => clearTimeout(timer);
  }, [ready, phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const recorded = ready && !!round?.correctAnswer;
  useEffect(() => {
    if (!recorded) return;
    if (!turns) return setRevealed(true);
    const timer = setTimeout(() => setRevealed(true), LAND_MS);
    return () => clearTimeout(timer);
  }, [recorded, turns]);

  // ── The result: announced by the server, and checked until it is in ──────
  useEffect(() => {
    if (phase !== "results") return;
    let tries = 0;
    let timer: ReturnType<typeof setTimeout>;
    let open = true;
    const check = () => {
      tries += 1;
      getMatch(matchId).then(({ match: m }) => {
        if (!open || !m) return false;
        const sides = (m.participants ?? []) as ServerSide[];
        const me = sides.find((p) => Number(p.userId) === myId);
        const them = sides.find((p) => Number(p.userId) !== myId);
        if (me) setMyScore(me.score ?? 0);
        if (them) {
          setTheirScore(them.score ?? 0);
          setTheirCount((n) => Math.max(n, them.answers?.length ?? 0));
        }
        if (m.winnerId == null) return false;
        const winner = Number(m.winnerId);
        const times: [number | null, number | null] = [timeOf(me), timeOf(them)];
        // Settled with questions still unanswered: somebody left, and it wasn't the winner.
        // Sudden death stops early with both on the same question: that's the game, not someone leaving.
        // Between people each plays at their own pace, so counts differ when it stops: only a forfeit is leaving.
        const stoppedTogether = endsEarly && (turns
          ? (me?.answers?.length ?? 0) === (them?.answers?.length ?? 0)
          : !sides.some((p) => p.status === "forfeited"));
        const unfinished = !stoppedTogether && [me, them].some((p) => (p?.answers?.length ?? 0) < total);
        const left = unfinished ? (winner === myId ? "them" : "me") : undefined;
        setWinnerId(winner);
        setSeconds(times);
        setLeftEarly(left);
        saveResult({ p1: me?.score ?? 0, p2: them?.score ?? 0, winnerId: winner, seconds: times, leftEarly: left });
        return true;
      }, () => false).then((settled) => {
        if (!open || settled) return;
        if (tries < POLL_MAX) timer = setTimeout(check, POLL_MS);
        else setWinnerId((w) => w ?? -1); // never settled: go by the scores we have
      });
    };
    check();
    return () => {
      open = false;
      clearTimeout(timer);
    };
  }, [phase, matchId, myId]); // eslint-disable-line react-hooks/exhaustive-deps

  const won = winnerId === null ? null : winnerId > 0 && myId !== null ? winnerId === myId : myScore > theirScore;

  // In turns the result is shown to both at once, so the scores hold still until then.
  const hold = !!turns && phase === "playing" && answered && !revealed;
  const held = (score: number, points = 0) => (hold ? score - points : score);

  return {
    phase, start: () => setPhase("playing"),
    questions, index, total, question, round, log,
    answered, revealed, locked, theirTurn, timeLeft, clock, mode, answer, inTurns: !!turns, aiChoosing, theirLeft,
    myScore: held(myScore, round?.mine?.points), theirScore: held(theirScore, round?.theirs?.points),
    theirCount, offline, won, seconds, leftEarly, saveFailed,
  };
}
