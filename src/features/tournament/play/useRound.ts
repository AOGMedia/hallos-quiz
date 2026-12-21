import { useCallback, useEffect, useRef, useState } from "react";
import { useTournamentRound } from "@/hooks/useTournament";
import { getMyUserId } from "@/lib/auth/currentUser";
import {
  onParticipantEliminated, onRoundEndedScoped, onTournamentAnswerRecordedScoped, onTournamentStateRestored,
  type RoundResultEntry,
} from "@/lib/socket/events";
import { onConnectionChange } from "@/lib/socket/socket";
import { joinTournament, submitTournamentAnswer } from "@/lib/socket/tournamentEmitters";
import { markStarted, wasStarted, type StoredRound } from "./stored";

const SECONDS = 10;
/** How long the answer stays up. The server allows for it (ANSWER_REVEAL_SEC). */
const REVEAL_MS = 1500;

export interface Mark {
  correct: boolean;
  answer?: string;
  points: number;
}

export type Phase = "playing" | "waiting" | "over" | "out";

/**
 * One round everybody plays at the same time, each at their own pace. The
 * server's clock starts with the round, so questions we already have are shown
 * at once; only a refresh in the middle waits to hear how far you got.
 */
export function useRound(round: StoredRound) {
  const { tournamentId, roundNumber } = round;
  const limit = round.timeLimit ?? SECONDS;
  const { data: saved, isLoading, refetch } = useTournamentRound(tournamentId, roundNumber);

  const [questions, setQuestions] = useState(round.questions ?? []);
  const [phase, setPhase] = useState<Phase>("playing");
  const [index, setIndex] = useState(0);
  /** undefined: still choosing. null: ran out of time. */
  const [pick, setPick] = useState<string | null | undefined>(undefined);
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(limit);
  const [results, setResults] = useState<RoundResultEntry[]>([]);
  /** When the next round starts, once this one is over. */
  const [nextAt, setNextAt] = useState<number | null>(null);
  const [offline, setOffline] = useState(false);
  const [resuming] = useState(() => !round.questions?.length || wasStarted(round));

  const loading = resuming && isLoading;
  const question = questions[index];
  const done = useRef(new Set<string>());
  const shownAt = useRef(Date.now());
  const at = useRef(0);
  at.current = index;
  const heard = useRef(false);
  const catchUp = useRef(false);

  const go = useCallback((to: number, total: number) => {
    if (to >= total) return setPhase((p) => (p === "playing" ? "waiting" : p));
    setIndex(to);
    setPick(undefined);
    setLeft(limit);
  }, [limit]);

  // Stay in the room: the next round, and being knocked out, are announced there.
  useEffect(() => { joinTournament(tournamentId); }, [tournamentId]);
  useEffect(() => onConnectionChange((connected) => setOffline(!connected)), []);

  // What the server has on us: once at the start, and again after a dropped connection.
  useEffect(() => {
    if (!saved) return;
    const first = !heard.current;
    heard.current = true;
    if (!first && !catchUp.current) return;
    if (first && done.current.size > 0) return; // already playing, and further on than this
    catchUp.current = false;

    const answered = new Set(saved.myEntry?.answers ?? []);
    if (saved.round.status === "completed") {
      setScore(saved.myEntry?.score ?? 0);
      setResults(saved.round.participants);
      return setPhase("over");
    }
    if (answered.size > 0) setScore(saved.myEntry?.score ?? 0);
    const fresh = first && (answered.size > 0 || !round.questions?.length) && saved.round.questions.length > 0;
    const list = fresh ? saved.round.questions : questions;
    if (fresh) setQuestions(list);
    if (!list.length) return;
    const next = list.findIndex((q) => !answered.has(q.id) && !done.current.has(q.id));
    if (next === -1) go(list.length, list.length);
    else if (next > at.current) go(next, list.length);
  }, [saved]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const mine = (id: string) => id === tournamentId;
    const stop = [
      onTournamentStateRestored((d) => {
        if (!mine(d.tournamentId)) return;
        catchUp.current = true;
        refetch();
      }),
      onTournamentAnswerRecordedScoped((d) => {
        const points = d.pointsEarned ?? 0;
        setMarks((m) => ({ ...m, [d.questionId]: { correct: !!d.correct, answer: d.correctAnswer, points } }));
        setScore((s) => s + points);
      }),
      onRoundEndedScoped((d) => {
        if (!mine(d.tournamentId) || d.roundNumber !== roundNumber) return;
        setResults(d.results);
        setNextAt(d.nextRoundInMs ? Date.now() + d.nextRoundInMs : null);
        setPhase((p) => (p === "out" ? p : "over"));
      }),
      // Told to the room and to us directly, so it can come twice.
      onParticipantEliminated((d) => {
        if (mine(d.tournamentId) && d.userId === getMyUserId()) setPhase("out");
      }),
    ];
    return () => stop.forEach((off) => off());
  }, [tournamentId, roundNumber, refetch]);

  const answer = useCallback((value: string | null) => {
    if (phase !== "playing" || !question || done.current.has(question.id)) return;
    done.current.add(question.id);
    markStarted(round);
    setPick(value);
    const now = Date.now();
    const answerSeconds = value === null ? limit : Math.min(limit, (now - shownAt.current) / 1000);
    submitTournamentAnswer({ tournamentId, roundNumber, questionId: question.id, answerId: value ?? "timeout", clientTimestamp: now, answerSeconds });
  }, [phase, question, round, tournamentId, roundNumber, limit]);

  const answerRef = useRef(answer);
  answerRef.current = answer;
  const choosing = phase === "playing" && !loading && !!question && pick === undefined;
  useEffect(() => {
    if (!choosing) return;
    shownAt.current = Date.now();
    let secs = limit;
    const timer = setInterval(() => {
      secs -= 1;
      setLeft(secs);
      if (secs > 0) return;
      clearInterval(timer);
      answerRef.current(null);
    }, 1000);
    return () => clearInterval(timer);
  }, [choosing, index, limit]);

  const answered = pick !== undefined;
  useEffect(() => {
    if (!answered || phase !== "playing") return;
    const timer = setTimeout(() => go(index + 1, questions.length), REVEAL_MS);
    return () => clearTimeout(timer);
  }, [answered, index, phase]); // eslint-disable-line react-hooks/exhaustive-deps

  return { phase, loading: loading || !question, questions, index, question, pick, answered, marks, score, left, limit, results, nextAt, offline, answer };
}
