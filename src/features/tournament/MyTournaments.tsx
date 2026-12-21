import type { ReactNode } from "react";
import EmptyState from "@/features/lobby/EmptyState";
import { FORMAT_LABELS, type MyTournamentParticipation, type Tournament, type TournamentFormat } from "@/lib/api/tournament";
import { formatMP, toAmount } from "@/lib/helpers/formatMP";
import { EmptyPodium, KindArt } from "./art";
import { Back, TimeLeft } from "./bits";
import { ordinal, when } from "./facts";
import { net, totals, useMine } from "./useMine";

interface MyTournamentsProps {
  onBack: () => void;
  onOpen: (t: Tournament) => void;
}

const signed = (mp: number) => `${mp > 0 ? "+" : mp < 0 ? "-" : ""}${formatMP(Math.abs(mp))} MP`;

const Line = ({ kind, name, note, children, onOpen }: { kind: TournamentFormat; name: string; note: string; children: ReactNode; onOpen?: () => void }) => {
  const inside = (
    <>
      <KindArt kind={kind} />
      <span><b className="lb-cut">{name}</b><small>{note}</small></span>
      <span className="a">{children}</span>
    </>
  );
  return <li>{onOpen ? <button type="button" onClick={onOpen}>{inside}</button> : <div>{inside}</div>}</li>;
};

const HOSTED: Record<string, { label: string; tone?: "wait" | "no" | "up" }> = {
  pending_review: { label: "Being checked", tone: "wait" },
  rejected: { label: "Not approved", tone: "no" },
  open: { label: "Open to join", tone: "up" },
  in_progress: { label: "Being played", tone: "wait" },
  completed: { label: "Finished" },
  cancelled: { label: "Cancelled" },
};

function endOf(p: MyTournamentParticipation): string {
  if (p.tournament.status === "cancelled") return "Cancelled, paid back";
  if (p.placement) return `You came ${ordinal(p.placement)}`;
  return p.tournament.format === "knockout" || p.tournament.format === "battle_royale"
    ? `Out in round ${Math.max(1, p.currentRound)}`
    : "Not in the top three";
}

/** What you entered, what you won, and what you hosted. */
const MyTournaments = ({ onBack, onOpen }: MyTournamentsProps) => {
  const { data, isLoading, isError, refetch } = useMine();
  const entries = data?.participations ?? [];
  const hosted = data?.proposals ?? [];
  const now = entries.filter((p) => p.tournament.status === "open" || p.tournament.status === "in_progress");
  const past = entries.filter((p) => p.tournament.status === "completed" || p.tournament.status === "cancelled");
  const sum = totals(entries);
  const cost = (t: Tournament) => `${FORMAT_LABELS[t.format]}, ${toAmount(t.entryFee) > 0 ? `${formatMP(t.entryFee)} MP entry` : "free entry"}`;

  return (
    <>
      <Back onClick={onBack} />
      <div className="pg-title tr-title"><h1>My tournaments</h1><p>What you entered and what you hosted</p></div>

      {isLoading ? (
        <ul className="tr-log" aria-busy="true" aria-label="Loading your tournaments">{Array.from({ length: 4 }, (_, i) => <li key={i} className="ghost" />)}</ul>
      ) : isError ? (
        <EmptyState title="Your tournaments didn't load" art={<EmptyPodium />} action={<button type="button" className="lb-btn" onClick={() => refetch()}>Try again</button>}>
          Check your connection and try again.
        </EmptyState>
      ) : entries.length + hosted.length === 0 ? (
        <EmptyState title="You haven't played one yet" art={<EmptyPodium />} action={<button type="button" className="lb-btn" onClick={onBack}>Find one to join</button>}>
          Join a tournament and it shows up here, with what you win.
        </EmptyState>
      ) : (
        <>
          {sum.finished > 0 && (
            <dl className="tr-sum">
              <div><dd className="lb-num">{sum.finished}</dd><dt>Finished</dt></div>
              <div><dd className="lb-num">{sum.won}</dd><dt>Won</dt></div>
              <div><dd className="lb-num">{sum.topThree}</dd><dt>Times in the top three</dt></div>
              <div className={sum.mp > 0 ? "up" : ""}><dd className="lb-num">{signed(sum.mp)}</dd><dt>Won, after entries</dt></div>
            </dl>
          )}

          {now.length > 0 && (
            <section>
              <h2 className="tr-h">On now or coming up</h2>
              <ul className="tr-log">
                {now.map((p) => (
                  <Line key={p.tournamentId} kind={p.tournament.format} name={p.tournament.name} note={cost(p.tournament)} onOpen={() => onOpen(p.tournament)}>
                    {p.tournament.status === "open"
                      ? <><TimeLeft to={p.tournament.startTime} over="Any moment" /><small>until it starts</small></>
                      : p.status === "eliminated"
                      ? <><b>You're out</b><small>Still being played</small></>
                      : <><b className="wait">On now</b><small>You're still in</small></>}
                  </Line>
                ))}
              </ul>
            </section>
          )}

          {past.length > 0 && (
            <section>
              <h2 className="tr-h">Finished</h2>
              <ul className="tr-log">
                {past.map((p) => {
                  const mp = p.tournament.status === "cancelled" ? 0 : net(p);
                  return (
                    <Line key={p.tournamentId} kind={p.tournament.format} name={p.tournament.name} note={cost(p.tournament)} onOpen={() => onOpen(p.tournament)}>
                      <b className={`lb-num ${mp > 0 ? "up" : ""}`}>{signed(mp)}</b><small>{endOf(p)}</small>
                    </Line>
                  );
                })}
              </ul>
              <p className="tr-note">Amounts are what you won minus what you paid to enter.</p>
            </section>
          )}

          {hosted.length > 0 && (
            <section>
              <h2 className="tr-h">Hosted by you</h2>
              <ul className="tr-log">
                {hosted.map((t) => {
                  const state = HOSTED[t.status] ?? { label: "Being checked" };
                  const live = t.status === "open" || t.status === "in_progress" || t.status === "completed";
                  return (
                    <Line
                      key={t.id}
                      kind={t.format}
                      name={t.name}
                      note={t.status === "rejected" && t.rejectionReason ? t.rejectionReason : `${live && t.status !== "open" ? "Started" : "Starts"} ${when(t.startTime)}`}
                      onOpen={live ? () => onOpen(t) : undefined}
                    >
                      <b className={state.tone}>{state.label}</b>
                    </Line>
                  );
                })}
              </ul>
            </section>
          )}
        </>
      )}
    </>
  );
};

export default MyTournaments;
