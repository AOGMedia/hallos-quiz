import { useMemo, useRef, useState } from "react";
import { addMinutes } from "date-fns";
import { DateTimeField } from "@/components/ui/date-time-field";
import { sounds } from "@/features/face-off/sounds";
import CategoryPicker from "@/features/lobby/CategoryPicker";
import { useCategories } from "@/hooks/useChallenge";
import { useProposeTournament } from "@/hooks/useTournament";
import { FORMAT_LABELS, type TournamentFormat } from "@/lib/api/tournament";
import { formatMP } from "@/lib/helpers/formatMP";
import { KindArt } from "./art";
import { Back, Oops } from "./bits";
import { feeText, when } from "./facts";
import { HOW, KINDS, hasSetRounds } from "./kinds";
import Stepper from "./Stepper";

// The server's own limits (tournamentService, quizInputSanitizer).
const SHORTEST_NAME = 3;
const MAX_ROUNDS = 10;
const FEWEST_PLAYERS = 2;
/** People need a real chance to join. */
const JOINING_LASTS_MIN = 30;
const GAP_MIN = 15;

interface HostFormProps {
  onBack: () => void;
  onMine: () => void;
}

const HostForm = ({ onBack, onMine }: HostFormProps) => {
  const { data: cats, isLoading } = useCategories();
  const { mutate: send, isPending, isSuccess, error } = useProposeTournament();
  const form = useRef<HTMLFormElement>(null);

  const [name, setName] = useState("");
  const [about, setAbout] = useState("");
  const [kind, setKind] = useState<TournamentFormat>("classic");
  const [category, setCategory] = useState<{ id: string; name: string } | null>(null);
  const [fee, setFee] = useState(100);
  const [min, setMin] = useState(4);
  const [max, setMax] = useState(50);
  const [rounds, setRounds] = useState(3);
  const [closes, setCloses] = useState<Date>();
  const [starts, setStarts] = useState<Date>();
  const [tried, setTried] = useState(false);

  const soonest = useMemo(() => addMinutes(new Date(), JOINING_LASTS_MIN), []);
  const wrong = {
    name: name.trim().length < SHORTEST_NAME && "Give it a name of at least 3 letters",
    category: !category && "Pick a category",
    closes: !closes ? "Pick when joining closes" : closes <= new Date() && "That time has passed",
    starts: !starts ? "Pick when it starts" : closes && starts <= closes && "It must start after joining closes",
  };
  const show = (key: keyof typeof wrong) => (tried && wrong[key]) || null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (Object.values(wrong).some(Boolean)) {
      requestAnimationFrame(() => form.current?.querySelector(".tr-wrong, .text-destructive")?.scrollIntoView({ block: "center" }));
      return;
    }
    send({
      name: name.trim(),
      description: about.trim() || undefined,
      format: kind,
      entryFee: fee,
      categoryId: category!.id,
      minParticipants: min,
      maxParticipants: max,
      registrationDeadline: closes!.toISOString(),
      startTime: starts!.toISOString(),
      totalRounds: rounds, // the server only uses it for the kinds with set rounds
    }, { onSuccess: () => sounds.win() });
  };

  if (isSuccess) {
    return (
      <div className="tr-end in-page">
        <KindArt kind={kind} chalk />
        <h1>Sent for a quick check</h1>
        <p>We'll tell you as soon as {name.trim()} is approved and open for players.</p>
        <button type="button" className="lb-btn main" onClick={onMine}>See my tournaments</button>
      </div>
    );
  }

  return (
    <>
      <Back onClick={onBack} />
      <div className="pg-title tr-title"><h1>Host a tournament</h1><p>We check it, then it opens for everyone</p></div>
      <form ref={form} className="tr-host" onSubmit={submit} noValidate>
        <div>
          <section>
            <h2>What is it?</h2>
            <label className="tr-label" htmlFor="host-name">Name</label>
            <input id="host-name" className={`tr-text ${show("name") ? "bad" : ""}`} maxLength={80} autoComplete="off" placeholder="Campus Quiz Night" value={name} onChange={(e) => setName(e.target.value)} />
            {show("name") && <p className="tr-wrong">{show("name")}</p>}
            <label className="tr-label" htmlFor="host-about">What should players expect? You can skip this</label>
            <textarea id="host-about" className="tr-text" maxLength={300} value={about} onChange={(e) => setAbout(e.target.value)} />
          </section>

          <section>
            <h2>What kind?</h2>
            <div className="tr-kinds" role="group" aria-label="Kind">
              {KINDS.map((k) => (
                <button type="button" key={k} aria-pressed={kind === k} onClick={() => { setKind(k); sounds.hop(); }}><KindArt kind={k} />{FORMAT_LABELS[k]}</button>
              ))}
            </div>
            <p className="tr-note">{HOW[kind]}</p>
          </section>

          <section>
            <CategoryPicker categories={cats?.categories ?? []} loading={isLoading} selected={category?.id ?? null} onPick={setCategory} />
            {show("category") && <p className="tr-wrong">{show("category")}</p>}
          </section>

          <section>
            <h2>Who can play?</h2>
            <div className="tr-three">
              <Stepper label="Entry in MP, 0 is free" value={fee} onChange={setFee} min={0} by={50} />
              <Stepper label="Fewest players" value={min} min={FEWEST_PLAYERS} onChange={(n) => { setMin(n); if (n > max) setMax(n); }} />
              <Stepper label="Most players" value={max} min={min} onChange={setMax} />
              {hasSetRounds(kind) && <Stepper label="Rounds" value={rounds} min={1} max={MAX_ROUNDS} onChange={setRounds} />}
            </div>
            {!hasSetRounds(kind) && <p className="tr-note">The number of rounds is set when it starts, from how many join.</p>}
          </section>

          <section>
            <h2>When?</h2>
            <div className="tr-pair">
              <div>
                <label className="tr-label" htmlFor="host-closes">Joining closes</label>
                <DateTimeField
                  id="host-closes"
                  value={closes}
                  min={soonest}
                  error={show("closes")}
                  onChange={(d) => {
                    setCloses(d);
                    if (d && starts && starts <= d) setStarts(undefined);
                  }}
                />
              </div>
              <div>
                <label className="tr-label" htmlFor="host-starts">It starts</label>
                <DateTimeField id="host-starts" value={starts} min={closes ? addMinutes(closes, GAP_MIN) : soonest} error={show("starts")} onChange={setStarts} />
              </div>
            </div>
          </section>

          {error && <Oops>{(error as Error).message}</Oops>}
          <button type="submit" className="lb-btn main lb-full" disabled={isPending}>{isPending ? "Sending" : "Send it for checking"}</button>
        </div>

        <aside className="tr-poster" aria-label="How it will look">
          <div className="card">
            <KindArt kind={kind} chalk />
            <div className="t">
              <h2>{name.trim() || "Your tournament"}</h2>
              <p>{FORMAT_LABELS[kind]}{category ? `, ${category.name}` : ""}</p>
              <p className="v">
                <span><b className="lb-num gold">{fee ? `${formatMP(fee * max)} MP` : "For fun"}</b>{fee ? "Pool if it fills up" : "No prize"}</span>
                <span><b className="lb-num">{feeText(fee)}</b>Entry</span>
              </p>
              {starts && <p>Starts {when(starts)}</p>}
            </div>
          </div>
          <p className="tr-note">This is how players will see it. The top three share the pool 60, 30 and 10 percent. If fewer than {min} join, everyone is paid back.</p>
        </aside>
      </form>
    </>
  );
};

export default HostForm;
