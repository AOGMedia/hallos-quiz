import { useState } from "react";
import EmptyState from "@/features/lobby/EmptyState";
import { useTournaments } from "@/hooks/useTournament";
import { FORMAT_LABELS, type Tournament, type TournamentFormat, type TournamentStatus } from "@/lib/api/tournament";
import { getMyUserId } from "@/lib/auth/currentUser";
import { formatMP, toAmount } from "@/lib/helpers/formatMP";
import { hasSeenTournamentIntro, useTournamentOnboardingStore } from "@/store/tournamentOnboardingStore";
import { useTournamentStore } from "@/store/tournamentStore";
import { Cup, EmptyPodium } from "./art";
import { TimeLeft } from "./bits";
import { feeText, pickHero } from "./facts";
import HowItWorks from "./HowItWorks";
import { KINDS } from "./kinds";
import Ticket from "./Ticket";
import { useMyEntries } from "./useMine";

type Shown = Extract<TournamentStatus, "open" | "in_progress" | "completed">;
const SHOWN: { id: Shown; label: string; none: string }[] = [
  { id: "open", label: "Open", none: "open" },
  { id: "in_progress", label: "Live", none: "live" },
  { id: "completed", label: "Finished", none: "finished" },
];

interface ListProps {
  onOpen: (t: Tournament) => void;
  onMine: () => void;
  onHost: () => void;
}

const List = ({ onOpen, onMine, onHost }: ListProps) => {
  const [status, setStatus] = useState<Shown>("open");
  const [kind, setKind] = useState<TournamentFormat | "all">("all");
  const [page, setPage] = useState(1);
  // Opens by itself the first time each account comes here.
  const [explaining, setExplaining] = useState(() => !hasSeenTournamentIntro(getMyUserId()));

  // The banner stays put while the list below is filtered. Unfiltered, both ask for the same thing once.
  const open = useTournaments({ status: "open", page: 1 });
  const query = useTournaments({ ...(kind === "all" ? {} : { format: kind }), status, page });
  const entries = useMyEntries();
  const joinedNow = useTournamentStore((s) => s.registeredIds);
  const isIn = (t: Tournament) => entries.has(t.id) || joinedNow.has(t.id);

  const hero = pickHero(open.data?.tournaments ?? []);
  const list = query.data?.tournaments ?? [];
  const pages = query.data?.totalPages ?? 1;

  const pick = (apply: () => void) => {
    apply();
    setPage(1);
  };
  const closeHow = () => {
    setExplaining(false);
    const me = getMyUserId();
    if (me) useTournamentOnboardingStore.getState().markSeen(me);
  };

  return (
    <>
      <div className="pg-title tr-title">
        <h1>Tournament</h1>
        <p>Play a crowd, win the pool</p>
        <div className="acts">
          <button type="button" className="lb-btn" onClick={() => setExplaining(true)}>How it works</button>
          <button type="button" className="lb-btn" onClick={onMine}>My tournaments</button>
          <button type="button" className="lb-btn" onClick={onHost}>Host one</button>
        </div>
      </div>

      {open.isLoading ? (
        <div className="tr-hero ghost" aria-hidden="true" />
      ) : hero ? (
        <section className="tr-hero" aria-label="Featured tournament">
          <div className="in">
            <p className="k">{toAmount(hero.prizePool) > 0 ? "Biggest pool you can still join" : "Open to join now"}</p>
            <h2>{hero.name}</h2>
            <p className="pool lb-num">{toAmount(hero.prizePool) > 0 ? <>{formatMP(hero.prizePool)}<small>MP</small></> : feeText(hero.entryFee)}</p>
            <div className="go">
              <button type="button" className="lb-btn main" onClick={() => onOpen(hero)}>
                {isIn(hero) ? "You're in. See it" : toAmount(hero.entryFee) > 0 ? `Join for ${formatMP(hero.entryFee)} MP` : "Join for free"}
              </button>
              <p>Starts in<TimeLeft to={hero.startTime} /></p>
              <p>Players in<b className="lb-num">{hero.maxParticipants ? `${hero.currentParticipants} of ${hero.maxParticipants}` : hero.currentParticipants}</b></p>
            </div>
          </div>
          <div className="art"><Cup /></div>
        </section>
      ) : !open.isError && (
        <section className="tr-hero" aria-label="Host a tournament">
          <div className="in">
            <p className="k">Nothing to join just now</p>
            <h2>Start the next one yourself</h2>
            <p className="ds">Pick the questions, the entry and the time. We check it, then it opens for everyone.</p>
            <div className="go"><button type="button" className="lb-btn main" onClick={onHost}>Host a tournament</button></div>
          </div>
          <div className="art"><Cup /></div>
        </section>
      )}

      <div className="tr-bar">
        <div className="lb-chips" role="group" aria-label="Which ones">
          {SHOWN.map((s) => (
            <button type="button" key={s.id} className="lb-chip" aria-pressed={status === s.id} onClick={() => pick(() => setStatus(s.id))}>{s.label}</button>
          ))}
        </div>
        <div className="lb-chips" role="group" aria-label="Kind">
          <button type="button" className="lb-chip" aria-pressed={kind === "all"} onClick={() => pick(() => setKind("all"))}>Every kind</button>
          {KINDS.map((k) => (
            <button type="button" key={k} className="lb-chip" aria-pressed={kind === k} onClick={() => pick(() => setKind(k))}>{FORMAT_LABELS[k]}</button>
          ))}
        </div>
      </div>

      {query.isLoading ? (
        <div className="tr-list" aria-busy="true" aria-label="Loading tournaments">
          {Array.from({ length: 4 }, (_, i) => <div key={i} className="tr-ticket ghost" />)}
        </div>
      ) : query.isError ? (
        <EmptyState
          title="The tournaments didn't load"
          art={<EmptyPodium />}
          action={<button type="button" className="lb-btn" onClick={() => { query.refetch(); open.refetch(); }}>Try again</button>}
        >
          Check your connection and try again.
        </EmptyState>
      ) : list.length === 0 ? (
        <EmptyState
          title={`No ${SHOWN.find((s) => s.id === status)!.none} ${kind === "all" ? "" : `${FORMAT_LABELS[kind]} `}tournaments`}
          art={<EmptyPodium />}
          action={status === "open" && <button type="button" className="lb-btn" onClick={onHost}>Host one</button>}
        >
          {status === "open" ? "New ones are added often. You can also host your own." : "Look under Open to find one to join."}
        </EmptyState>
      ) : (
        <div className="tr-list">
          {list.map((t, i) => <Ticket key={t.id} t={t} i={i} mine={entries.get(t.id)} joined={isIn(t)} onOpen={() => onOpen(t)} />)}
        </div>
      )}

      {pages > 1 && !query.isLoading && (
        <div className="lb-pages tr-pages">
          <button type="button" className="lb-btn" disabled={page <= 1 || query.isFetching} onClick={() => setPage(page - 1)}>Back</button>
          <span>Page {page} of {pages}</span>
          <button type="button" className="lb-btn" disabled={page >= pages || query.isFetching} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}

      {explaining && <HowItWorks onClose={closeHow} />}
    </>
  );
};

export default List;
