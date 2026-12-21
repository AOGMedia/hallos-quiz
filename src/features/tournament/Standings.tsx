import { useState } from "react";
import Face from "@/features/face-off/Face";
import EmptyState from "@/features/lobby/EmptyState";
import { useTournamentDetail, useTournamentLeaderboard, useTournamentRound } from "@/hooks/useTournament";
import type { TournamentFormat, TournamentParticipant } from "@/lib/api/tournament";
import { getMyUserId } from "@/lib/auth/currentUser";
import { formatMP, toAmount } from "@/lib/helpers/formatMP";
import { EmptyPodium } from "./art";
import { Back } from "./bits";
import { ordinal, players, roundNow } from "./facts";
import { knocksOut } from "./kinds";
import RoundRows from "./RoundRows";
import Row from "./Row";
import { useRoom } from "./useRoom";

const STEP = 50;

/** The small line under a name: their speed, or how far they got. */
function noteFor(p: TournamentParticipant, kind: TournamentFormat | undefined, playing: boolean, totalRounds: number) {
  if (knocksOut(kind)) {
    if (p.status === "winner") return "Champion";
    if (p.status !== "eliminated") return "Still in";
    return p.currentRound >= totalRounds && !playing ? "Reached the final" : `Out in round ${Math.max(1, p.currentRound)}`;
  }
  if (playing && p.status === "eliminated") return "Left";
  // Text from the server ("5.20"), so read it as a number.
  return p.averageTime != null ? `${toAmount(p.averageTime).toFixed(1)}s a question` : undefined;
}

const Standings = ({ id, name, onBack }: { id: string; name?: string; onBack: () => void }) => {
  const { data, isLoading, isError, refetch } = useTournamentLeaderboard(id);
  const { data: detail } = useTournamentDetail(id);
  const [round, setRound] = useState(0); // 0 is the whole tournament
  const [shown, setShown] = useState(STEP);
  const one = useTournamentRound(id, round, { enabled: round > 0 });
  useRoom(id, data?.status, data?.participants);

  const title = detail?.tournament.name || name || "Standings";
  const head = (note?: React.ReactNode) => (
    <>
      <Back onClick={onBack} />
      <div className="pg-title tr-title"><h1>{title}</h1>{note && <p>{note}</p>}</div>
    </>
  );

  if (isLoading) {
    return <>{head()}<ol className="tr-rows" aria-busy="true" aria-label="Loading the standings">{Array.from({ length: 6 }, (_, i) => <li key={i} className="tr-row ghost" />)}</ol></>;
  }
  if (isError || !data) {
    return (
      <>
        {head()}
        <EmptyState title="The standings didn't load" art={<EmptyPodium />} action={<button type="button" className="lb-btn" onClick={() => refetch()}>Try again</button>}>
          Check your connection and try again.
        </EmptyState>
      </>
    );
  }

  const kind = detail?.tournament.format;
  const playing = data.status === "in_progress";
  const done = data.status === "completed";
  const list = data.participants;
  const count = list.length;
  const total = data.totalRounds ?? 0;
  const at = roundNow(data);
  // Only rounds that are over have results. A finished one-round tournament still counts from 0.
  const rounds = done ? at : playing ? at - 1 : 0;

  const myId = getMyUserId();
  const meAt = list.findIndex((p) => p.userId === myId);
  const me = list[meAt];
  const myPlace = me && (me.placement ?? me.rank);
  const above = !done && meAt > 0 && !knocksOut(kind) && me.status !== "eliminated" ? list[meAt - 1] : undefined;
  const gap = above ? above.totalScore - me.totalScore : 0;
  const started = done || list.some((p) => p.totalScore > 0);
  const prizeOf = (p: TournamentParticipant) => toAmount(p.prizeWon);
  const top = [list[1], list[0], list[2]];

  return (
    <>
      {head(done ? `Finished, ${players(count)}` : playing ? <span className="tr-live">Round {at}{total ? ` of ${total}` : ""} is on</span> : data.status === "cancelled" ? "Cancelled, and everyone was paid back" : undefined)}

      {round === 0 && started && count > 1 && (
        <section className={`tr-podium ${count < 3 ? "pair" : ""}`} aria-label="Top three">
          {top.map((p, i) => p && (
            <div key={p.userId} className={`a${[2, 1, 3][i]}`}>
              <span className="f"><Face name={p.nickname} avatar={p.avatarUrl ?? undefined} side="you" /></span>
              <small>{[done ? "Winner" : "Leading", "2nd", "3rd"][[1, 0, 2][i]]}</small>
              <b className="lb-cut">{p.userId === myId ? "You" : p.nickname}</b>
              <em className="lb-num">{done && prizeOf(p) > 0 ? `${formatMP(prizeOf(p))} MP` : p.totalScore}</em>
            </div>
          ))}
        </section>
      )}

      {round === 0 && me && started && (
        <p className="tr-me">
          <span>{done || me.status === "eliminated" ? "You finished" : "You are"}</span>
          <b className="lb-num">{ordinal(myPlace)}</b>
          <span>of {count}{above ? (gap > 0 ? `, ${gap} ${gap === 1 ? "point" : "points"} behind ${above.nickname}` : `, level with ${above.nickname}`) : ""}</span>
          {done && prizeOf(me) > 0 && <b className="up lb-num">+{formatMP(prizeOf(me))} MP</b>}
        </p>
      )}

      {rounds > 0 && (
        <div className="tr-bar">
          <div className="lb-chips" role="group" aria-label="Which round">
            {Array.from({ length: rounds + 1 }, (_, n) => (
              <button type="button" key={n} className="lb-chip" aria-pressed={round === n} onClick={() => setRound(n)}>{n ? `Round ${n}` : "Overall"}</button>
            ))}
          </div>
        </div>
      )}

      {round === 0 ? (
        count === 0 ? (
          <EmptyState title="Nobody is in it yet" art={<EmptyPodium />}>The standings fill up once people join and play.</EmptyState>
        ) : (
          <>
            <ol className="tr-rows">
              {list.slice(0, shown).map((p, i) => (
                <Row
                  key={p.userId}
                  i={i}
                  place={p.rank}
                  name={p.nickname}
                  avatar={p.avatarUrl}
                  me={p.userId === myId}
                  note={noteFor(p, kind, playing, total)}
                  score={p.totalScore}
                  prize={done ? (prizeOf(p) > 0 ? `${formatMP(prizeOf(p))} MP` : "") : undefined}
                  out={playing && p.status === "eliminated"}
                />
              ))}
            </ol>
            {count > shown && <div className="tr-more"><button type="button" className="lb-btn" onClick={() => setShown(shown + STEP)}>Show more players</button></div>}
          </>
        )
      ) : one.isLoading ? (
        <ol className="tr-rows" aria-busy="true" aria-label="Loading the round">{Array.from({ length: 4 }, (_, i) => <li key={i} className="tr-row ghost" />)}</ol>
      ) : one.data?.round.participants?.length ? (
        <RoundRows results={one.data.round.participants} people={list} myId={myId} />
      ) : (
        <EmptyState title={`Round ${round} didn't load`} art={<EmptyPodium />} action={<button type="button" className="lb-btn" onClick={() => one.refetch()}>Try again</button>}>
          Check your connection and try again.
        </EmptyState>
      )}
    </>
  );
};

export default Standings;
