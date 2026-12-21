import { useEffect, useState } from "react";
import type { QuizProfile } from "@/lib/api/quizProfile";

const fmt = (n: number | undefined) => Math.round(n ?? 0).toLocaleString("en");

/** Matches, tournaments and accuracy: every number the old page had. */
const StatPanels = ({ profile }: { profile: QuizProfile }) => {
  const { lobbyStats: l, tournamentStats: t, overallStats: o } = profile;
  const accuracy = o.totalQuestions > 0 ? (o.correctAnswers / o.totalQuestions) * 100 : o.accuracy ?? 0;
  const [grown, setGrown] = useState(0);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setGrown(accuracy));
    return () => cancelAnimationFrame(frame);
  }, [accuracy]);

  return (
    <div className="idn-grid">
      <section className="idn-box">
        <h3>Matches</h3>
        <dl>
          <div><dt>Played</dt><dd className="lb-num">{fmt(l.totalMatches)}</dd></div>
          <div><dt>Won</dt><dd className="lb-num">{fmt(l.wins)}</dd></div>
          <div><dt>Lost</dt><dd className="lb-num">{fmt(l.losses)}</dd></div>
          <div><dt>Morgan Points won</dt><dd className="lb-num gold">{fmt(l.totalWinnings)}</dd></div>
        </dl>
      </section>
      <section className="idn-box t">
        <h3>Tournaments</h3>
        <dl>
          <div><dt>Entered</dt><dd className="lb-num">{fmt(t.tournamentsEntered)}</dd></div>
          <div><dt>Won</dt><dd className="lb-num">{fmt(t.tournamentsWon)}</dd></div>
          <div><dt>Top 3</dt><dd className="lb-num">{fmt(t.top3Finishes)}</dd></div>
          <div><dt>Prizes</dt><dd className="lb-num gold">{fmt(t.totalPrizeMoney)} MP</dd></div>
        </dl>
      </section>
      <section className="idn-box a">
        <h3>Accuracy</h3>
        <dl>
          <div><dt>Questions</dt><dd className="lb-num">{fmt(o.totalQuestions)}</dd></div>
          <div><dt>Right</dt><dd className="lb-num">{fmt(o.correctAnswers)}</dd></div>
        </dl>
        <div className="idn-acc" aria-hidden="true"><i><b style={{ width: `${grown}%` }} /></i></div>
        <p className="idn-accline"><b className="lb-num">{Math.round(accuracy)}%</b> of your answers are right</p>
      </section>
    </div>
  );
};

export default StatPanels;
