import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Face from "@/features/face-off/Face";
import EmptyState from "@/features/lobby/EmptyState";
import { useChutaBalance } from "@/hooks/useChutaWallet";
import { useTournamentDetail } from "@/hooks/useTournament";
import { FORMAT_LABELS } from "@/lib/api/tournament";
import { getMyUserId } from "@/lib/auth/currentUser";
import { formatMP, toAmount } from "@/lib/helpers/formatMP";
import { useTournamentStore } from "@/store/tournamentStore";
import { EmptyPodium, KindArt } from "./art";
import { Back, Seats, TimeLeft } from "./bits";
import { isClosed, isFull, ordinal, players, prizes, roundNow, stillNeeded, when } from "./facts";
import { JoinSheet, LeaveSheet } from "./JoinSheets";
import { HOW } from "./kinds";
import { useRoom } from "./useRoom";

const NAMES_SHOWN = 40;

interface OnePageProps {
  id: string;
  onBack: () => void;
  onStandings: () => void;
}

/** One tournament: what it pays, who it needs, and the way in. */
const OnePage = ({ id, onBack, onStandings }: OnePageProps) => {
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = useTournamentDetail(id);
  const { data: wallet } = useChutaBalance();
  // The server knows best. Ours only covers the moment before it answers again.
  const joinedNow = useTournamentStore((s) => s.registeredIds.has(id));
  const [sheet, setSheet] = useState<"join" | "leave" | null>(null);
  const t = data?.tournament;
  useRoom(id, t?.status, data?.participantsHidden ? undefined : t?.participants);

  if (isLoading) {
    return <><Back onClick={onBack} /><div className="tr-hero ghost" role="status" aria-label="Loading the tournament" /></>;
  }
  if (isError || !data || !t) {
    return (
      <>
        <Back onClick={onBack} />
        <EmptyState
          title={isError ? "This tournament didn't load" : "This tournament isn't here"}
          art={<EmptyPodium />}
          action={<button type="button" className="lb-btn" onClick={isError ? () => refetch() : onBack}>{isError ? "Try again" : "See all tournaments"}</button>}
        >
          {isError ? "Check your connection and try again." : "It may have been cancelled or taken down."}
        </EmptyState>
      </>
    );
  }

  const now = { ...t, currentParticipants: data.participantCount };
  const open = t.status === "open";
  const joined = data.isRegistered || joinedNow;
  const fee = toAmount(t.entryFee);
  const pool = toAmount(data.prizePool ?? t.prizePool);
  const balance = wallet ? toAmount(wallet.balance) : undefined;
  const poor = balance !== undefined && balance < fee;
  const closed = isClosed(t);
  const full = isFull(now);
  const needs = stillNeeded(now);
  const me = getMyUserId();
  const split = prizes(pool, t.prizeDistribution);
  const startsIn = <p>Starts in<TimeLeft to={t.startTime} over="Any moment" /></p>;

  return (
    <>
      <Back onClick={onBack} />
      <section className={`tr-hero one ${t.format}`} aria-label={t.name}>
        <div className="in">
          <p className="k">{[FORMAT_LABELS[t.format], t.categoryName].filter(Boolean).join(", ")}</p>
          <h1>{t.name}</h1>
          <p className="pool lb-num">{pool > 0 ? <>{formatMP(pool)}<small>{open ? "MP so far" : "MP"}</small></> : fee > 0 ? <>0<small>MP so far</small></> : "For fun"}</p>
          {t.description && <p className="ds">{t.description}</p>}
          <div className="go">
            {t.status === "cancelled" ? (
              <p>This one was cancelled, and everyone was paid back.</p>
            ) : !open ? (
              <>
                <button type="button" className="lb-btn main" onClick={onStandings}>See the standings</button>
                {t.status === "in_progress" && <p>Being played<b className="lb-num">Round {roundNow(t)}{t.totalRounds ? ` of ${t.totalRounds}` : ""}</b></p>}
              </>
            ) : joined ? (
              <>
                <p>You're in. Starts in<TimeLeft to={t.startTime} over="Any moment" /></p>
                {!closed && (
                  <button type="button" className="lb-btn" onClick={() => setSheet("leave")}>
                    {fee > 0 ? `Leave and get ${formatMP(fee)} MP back` : "Leave"}
                  </button>
                )}
              </>
            ) : full || closed ? (
              <><button type="button" className="lb-btn main" disabled>{full ? "It's full" : "Joining has closed"}</button>{startsIn}</>
            ) : poor ? (
              <><button type="button" className="lb-btn main" onClick={() => navigate("/wallet")}>Get Morgan Points</button><p>Entry is {formatMP(fee)} MP<b className="lb-num">You have {formatMP(balance)}</b></p></>
            ) : (
              <><button type="button" className="lb-btn main" onClick={() => setSheet("join")}>{fee > 0 ? `Join for ${formatMP(fee)} MP` : "Join for free"}</button>{startsIn}</>
            )}
          </div>
        </div>
        <div className="art"><KindArt kind={t.format} /></div>
      </section>

      <div className="tr-two">
        <section className="tr-box">
          <h2>Top three share the pool</h2>
          <p>
            {fee === 0 ? "Free to enter, so there is no prize this time."
              : !open || full || closed ? "The pool is set."
              : `Each new player adds ${formatMP(fee)} MP${t.maxParticipants ? `, up to ${formatMP(fee * t.maxParticipants)} MP` : ""}.`}
          </p>
          <div className="tr-prizes">
            {[1, 0, 2].map((i) => (
              <div key={i} className={`p${i + 1}`}>
                <b className="lb-num">{pool > 0 ? formatMP(split[i].amount) : ordinal(i + 1)}</b>
                {fee > 0 && <span>{pool > 0 ? `${ordinal(i + 1)}, ` : ""}{split[i].percent}%</span>}
              </div>
            ))}
          </div>
        </section>

        <section className="tr-box">
          <h2>{t.maxParticipants ? `${data.participantCount} of ${players(t.maxParticipants)}` : players(data.participantCount)}</h2>
          {open && (
            <p>
              {needs > 0 ? `Needs ${needs} more by closing time, or everyone is paid back.` : `Enough to go ahead. It needed ${t.minParticipants}.`}
            </p>
          )}
          <Seats t={now} />
          <dl className="tr-when">
            <div><dt>Joining closes</dt><dd>{when(t.registrationDeadline)}</dd></div>
            <div><dt>{open ? "Starts" : "Started"}</dt><dd>{when(t.startTime)}</dd></div>
            <div><dt>Rounds</dt><dd>{t.totalRounds ?? "Set when it starts"}</dd></div>
            <div><dt>Each round</dt><dd>10 questions</dd></div>
          </dl>
        </section>
      </div>

      <section className="tr-box">
        <h2>How {FORMAT_LABELS[t.format]} works</h2>
        <p>{HOW[t.format]}{open && " You see who you are up against once it starts."}</p>
      </section>

      {!data.participantsHidden && t.participants.length > 0 && (
        <section className="tr-box">
          <h2>Who is in it</h2>
          <ul className="tr-who">
            {t.participants.slice(0, NAMES_SHOWN).map((p) => {
              const name = p.nickname ?? `Player ${p.userId}`;
              return (
                <li key={p.userId} className={t.status === "in_progress" && p.status === "eliminated" ? "out" : ""}>
                  <span className="f"><Face name={name} avatar={p.avatarUrl ?? undefined} side="you" lazy /></span>
                  <span className="lb-cut">{p.userId === me ? "You" : name}</span>
                </li>
              );
            })}
            {t.participants.length > NAMES_SHOWN && <li className="more">and {t.participants.length - NAMES_SHOWN} more</li>}
          </ul>
        </section>
      )}

      {sheet === "join" && <JoinSheet t={t} balance={balance} onClose={() => setSheet(null)} />}
      {sheet === "leave" && <LeaveSheet t={t} onClose={() => setSheet(null)} />}
    </>
  );
};

export default OnePage;
