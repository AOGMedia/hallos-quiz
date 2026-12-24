interface TermsProps {
  categories: string[];
  points: number;
  pointsLabel?: string;
  /** A way to play, such as "Speed round". Left out for a normal game. */
  gameType?: string | null;
}

/** What is being played for: the category and the Morgan Points each side puts in. */
const Terms = ({ categories, points, pointsLabel = "Points each", gameType }: TermsProps) => (
  <dl className="lb-terms">
    {gameType && (
      <div>
        <dt>Type of game</dt>
        <dd>{gameType}</dd>
      </div>
    )}
    <div>
      <dt>Category</dt>
      <dd>{categories.join(", ")}</dd>
    </div>
    <div>
      <dt>{points > 0 ? pointsLabel : "Points"}</dt>
      <dd className={points > 0 ? "mp lb-num" : ""}>{points > 0 ? `${points.toLocaleString()} MP` : "Free match"}</dd>
    </div>
  </dl>
);

export default Terms;
