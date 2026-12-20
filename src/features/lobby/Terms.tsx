interface TermsProps {
  categories: string[];
  points: number;
  pointsLabel?: string;
}

/** What is being played for: the category and the Morgan Points each side puts in. */
const Terms = ({ categories, points, pointsLabel = "Points each" }: TermsProps) => (
  <dl className="lb-terms">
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
