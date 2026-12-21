import { useState } from "react";
import type { TournamentParticipant } from "@/lib/api/tournament";
import type { RoundResultEntry } from "@/lib/socket/events";
import { placed, spent } from "./facts";
import MatchSheet from "./MatchSheet";
import Row from "./Row";

interface RoundRowsProps {
  results: RoundResultEntry[];
  /** Names and pictures: a round's results only carry user numbers. */
  people: TournamentParticipant[];
  myId: number | null;
}

/** Everyone in one round. In a knockout, each opens the match it came from. */
const RoundRows = ({ results, people, myId }: RoundRowsProps) => {
  const [match, setMatch] = useState<string | null>(null);
  const who = (userId: number) => {
    const p = people.find((x) => x.userId === userId);
    return { name: p?.nickname ?? `Player ${userId}`, avatar: p?.avatarUrl };
  };

  return (
    <>
      <ol className="tr-rows">
        {placed(results).map((r, i) => {
          const time = spent(r.completionTime);
          return (
            <Row
              key={r.userId}
              i={i}
              place={r.rank}
              {...who(r.userId)}
              me={r.userId === myId}
              note={r.bye ? "Free pass" : time && `${time} in all`}
              score={r.score}
              onOpen={r.matchId ? () => setMatch(r.matchId!) : undefined}
            />
          );
        })}
      </ol>
      {match && <MatchSheet matchId={match} myId={myId} who={who} onClose={() => setMatch(null)} />}
    </>
  );
};

export default RoundRows;
