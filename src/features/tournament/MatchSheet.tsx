import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import Sheet from "@/features/shared/Sheet";
import { getMatch } from "@/lib/api/lobby";
import Row from "./Row";
import { spent } from "./facts";

interface MatchSheetProps {
  matchId: string;
  myId: number | null;
  who: (userId: number) => { name: string; avatar?: string | null };
  onClose: () => void;
}

/** How one knockout match went. */
const MatchSheet = ({ matchId, myId, who, onClose }: MatchSheetProps) => {
  const { data, isLoading } = useQuery({ queryKey: ["tournaments", "match", matchId], queryFn: () => getMatch(matchId) });
  const match = data?.match;
  const winner = match?.winnerId ?? null;
  const sides = [...(match?.participants ?? [])].sort((a, b) => Number(b.userId === winner) - Number(a.userId === winner));

  return (
    <Sheet
      title="The match"
      lead={match && (match.status !== "completed" ? "Still being played." : winner ? `${winner === myId ? "You" : who(winner).name} went through.` : "Nobody went through.")}
      onClose={onClose}
    >
      {isLoading ? (
        <p className="sh-lead flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading the match</p>
      ) : !match ? (
        <p className="sh-lead">This match didn't load. Close this and try again.</p>
      ) : (
        <ol className="tr-rows">
          {sides.map((p, i) => {
            const time = spent(p.completionTime);
            return (
              <Row
                key={p.userId}
                i={i}
                place={i + 1}
                {...who(p.userId)}
                me={p.userId === myId}
                note={time && `${time} from first answer to last`}
                score={p.score}
                out={winner !== null && p.userId !== winner}
              />
            );
          })}
        </ol>
      )}
    </Sheet>
  );
};

export default MatchSheet;
