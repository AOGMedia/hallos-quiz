import Face from "@/features/face-off/Face";
import { Crest } from "@/features/clubs/art";
import "@/features/clubs/clubs.css";
import { formatPoints, type BoardRow } from "./rows";

interface RankTableProps {
  columns: [string, string, string];
  rows: BoardRow[];
  /** The players next to you, shown under the list when you're further down. */
  around?: BoardRow[];
  myId: number | null;
}

const Line = ({ row, mine, i }: { row: BoardRow; mine: boolean; i: number }) => (
  <div role="row" className={`lbd-rw ${row.rank <= 3 ? "top" : ""} ${mine ? "mine" : ""}`} style={{ "--i": i } as React.CSSProperties}>
    <span role="cell" className="num lb-num">{row.rank}</span>
    <span role="cell" className="p">
      <span className="face cl-ring" data-club={row.club ?? undefined}><Face name={row.name} avatar={row.avatar} side="you" lazy /><Crest club={row.club} at="row" /></span>
      <span>
        <b className="lb-cut cl-name" data-club={row.club ?? undefined}>{mine ? "You" : row.name}</b>
        <small>{row.note}</small>
      </span>
    </span>
    <span role="cell" className="v mp lb-num">{formatPoints(row.points)}</span>
    <span role="cell" className="v dim lb-num">{row.second}</span>
    <span role="cell" className="v dim lb-num">{row.third}</span>
  </div>
);

const RankTable = ({ columns, rows, around = [], myId }: RankTableProps) => {
  const shownIds = new Set(rows.map((r) => r.userId));
  const near = around.filter((r) => !shownIds.has(r.userId) && r.rank > (rows[rows.length - 1]?.rank ?? 0));
  return (
    <div className="lbd-table" role="table" aria-label="Rankings">
      <div role="row" className="lbd-head">
        <span role="columnheader">#</span>
        <span role="columnheader">Player</span>
        {columns.map((c) => <span role="columnheader" key={c}>{c}</span>)}
      </div>
      {rows.map((row, i) => <Line key={row.userId} row={row} mine={row.userId === myId} i={i} />)}
      {near.length > 0 && (
        <>
          <p className="lbd-gap">Around you</p>
          {near.map((row, i) => <Line key={row.userId} row={row} mine={row.userId === myId} i={rows.length + i} />)}
        </>
      )}
    </div>
  );
};

export default RankTable;
