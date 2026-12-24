import Face from "@/features/face-off/Face";
import { Crest } from "@/features/clubs/art";
import "@/features/clubs/clubs.css";
import { formatPoints, type BoardRow } from "./rows";

/** The top three as big portraits: second, first (taller), third. */
const Podium = ({ rows }: { rows: BoardRow[] }) => {
  const [first, second, third] = rows;
  const steps: [BoardRow | undefined, number][] = [[second, 2], [first, 1], [third, 3]];
  return (
    <section className="lbd-podium" aria-label="Top three">
      {steps.map(([row, place]) =>
        row ? (
          <article key={place} className={`lbd-step ${place === 1 ? "first" : ""}`}>
            <div className="pic" data-club={row.club ?? undefined}><Face name={row.name} avatar={row.avatar} side="you" /><Crest club={row.club} at="pod" /></div>
            <span className="rk lb-num" aria-label={`Number ${place}`}>{place}</span>
            <div className="who">
              <h3 className="lb-cut cl-name" data-club={row.club ?? undefined}>{row.name}</h3>
              <p className="mp lb-num">{formatPoints(row.points)}<small>MP</small></p>
              <p className="sub">{row.note}, {row.third} win rate</p>
            </div>
          </article>
        ) : (
          <div key={place} aria-hidden="true" />
        )
      )}
    </section>
  );
};

export default Podium;
