import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Sheet from "@/features/shared/Sheet";
import Face from "@/features/face-off/Face";
import { sounds } from "@/features/face-off/sounds";
import type { AiModeId, AiOpponent } from "@/features/ai-opponents/api";
import type { Climb, ClimbPlay, PlayMode } from "@/lib/api/climb";
import { ModeMark, Padlock } from "../art";
import { Fill } from "../ui";
import { useClimb } from "../useClimb";
import "./play.css";

/**
 * The lobby's Boss of the week and Ways to play (stage 4b). AI games only:
 * free, never on your record. Shows nothing until the server's climb says the
 * ways to play are on, or when there are no AI players to play.
 */
export type StartMode = (opponent: AiOpponent, mode: { id: AiModeId; name: string }) => void;

interface PlaySectionProps {
  opponents: AiOpponent[];
  onStart: StartMode;
}

const DAY_MS = 86_400_000;
const daysLeft = (ends: string) => Math.max(1, Math.ceil((Date.parse(ends) - Date.now()) / DAY_MS));
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

type Pop = { k: "boss" } | { k: "mode"; mode: PlayMode } | null;

const PlaySection = ({ opponents, onStart }: PlaySectionProps) => {
  const climb = useClimb().data;
  const play = climb?.play;
  const [pop, setPop] = useState<Pop>(null);
  if (!play || opponents.length === 0) return null;

  const boss = opponents.find((o) => o.key === play.boss.key);
  const b = play.boss;
  const open = (next: Pop) => {
    sounds.hop();
    setPop(next);
  };

  return (
    <>
      {boss && (
        <section className="cx-boss" aria-label="Boss of the week">
          <div className="txt">
            <p className="kick">Boss of the week</p>
            <h2>{b.beaten ? "You beat the boss" : `Boss ${boss.nickname}`}</h2>
            <div className="lb-chips">{b.rules.map((r) => <span key={r} className="lb-chip">{r}</span>)}</div>
            <div className="act">
              <button type="button" className="lb-btn main" onClick={() => open({ k: "boss" })}>
                {b.beaten ? "See your card" : `Take ${boss.nickname} on`}
              </button>
              <small>
                {b.beaten
                  ? "New boss on Monday"
                  : `${b.triesLeft} of ${b.tries} tries left today. ${plural(daysLeft(b.ends), "day")} left`}
              </small>
            </div>
          </div>
          <div className="lb-half r">
            <Face name={boss.nickname} avatar={boss.avatarUrl} side="opp" lazy />
            <span className="cx-reward-tag"><span>{b.beaten ? "Card won" : "Legendary card"}</span></span>
            <div className="lb-plate"><h2 className="lb-cut">{boss.nickname}</h2></div>
          </div>
        </section>
      )}

      <div className="lb-head"><h2>Ways to play</h2><p>Against AI players. More open as you climb the season road.</p></div>
      <div className="cx-modes">
        {play.modes.map((m) => (
          <button key={m.id} type="button" className={`cx-mode cx-press ${m.open ? "" : "off"}`} onClick={() => open({ k: "mode", mode: m })}>
            <ModeMark mode={m.name} size={60} off={!m.open} />
            <div>
              <b>{m.name}</b>
              {m.open ? <span>{m.id === "ladder" && play.ladder.best > 0 ? `Best climb: ${play.ladder.best} of ${play.ladder.of}` : m.line}</span>
                : <span className="need"><Padlock size={11} tone="#2a1d00" /><span>Opens at level {m.at}</span></span>}
            </div>
          </button>
        ))}
      </div>

      {pop?.k === "boss" && boss && (
        <BossSheet play={play} boss={boss} onClose={() => setPop(null)} onStart={() => { setPop(null); onStart(boss, { id: "boss", name: "Boss of the week" }); }} />
      )}
      {pop?.k === "mode" && climb && (
        <ModeSheet
          mode={pop.mode}
          play={play}
          climb={climb}
          opponents={opponents}
          onClose={() => setPop(null)}
          onStart={(o) => { setPop(null); onStart(o, { id: pop.mode.id, name: pop.mode.name }); }}
        />
      )}
    </>
  );
};

const BossSheet = ({ play, boss, onClose, onStart }: { play: ClimbPlay; boss: AiOpponent; onClose: () => void; onStart: () => void }) => {
  const navigate = useNavigate();
  const b = play.boss;
  return (
    <Sheet title={b.beaten ? `Boss ${boss.nickname} is beaten` : `Beat Boss ${boss.nickname}`} onClose={onClose}>
      <p className="sub">
        {b.beaten
          ? `Their Legendary card is in your album. A new boss comes on Monday.`
          : `Win before Sunday night for their Legendary card. The boss plays by their own rules.`}
      </p>
      <dl className="lb-terms">
        {b.rules.map((r, i) => <div key={r}><dt>Rule {i + 1}</dt><dd>{r}</dd></div>)}
        <div><dt>Prize</dt><dd className="mp">Legendary Boss {boss.nickname} card</dd></div>
        {!b.beaten && <div><dt>Tries left today</dt><dd>{b.triesLeft} of {b.tries}</dd></div>}
      </dl>
      <div className="lb-acts">
        {b.beaten ? (
          <button type="button" className="lb-btn main" onClick={() => navigate("/missions?tab=album")}>See the card</button>
        ) : (
          <button type="button" className="lb-btn main" disabled={b.triesLeft === 0} onClick={onStart}>
            {b.triesLeft ? "Start the game" : "No tries left today"}
          </button>
        )}
        <button type="button" className="lb-btn" onClick={onClose}>Not now</button>
      </div>
    </Sheet>
  );
};

interface ModeSheetProps {
  mode: PlayMode;
  play: ClimbPlay;
  climb: Climb;
  opponents: AiOpponent[];
  onClose: () => void;
  onStart: (opponent: AiOpponent) => void;
}

const ModeSheet = ({ mode, play, climb, opponents, onClose, onStart }: ModeSheetProps) => {
  const navigate = useNavigate();
  const ladder = mode.id === "ladder";
  const byKey = (k: string) => opponents.find((o) => o.key === k);
  // The ladder picks who is next; the other ways let you choose.
  const fixed = ladder ? byKey(play.ladder.next) : undefined;
  const [picked, setPicked] = useState<string>(opponents[0]?.key ?? "");
  const opponent = fixed ?? byKey(picked);
  const needXp = (mode.at - 1) * climb.levelXp;

  return (
    <Sheet title={mode.name} plain onClose={onClose}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 6 }}>
        <ModeMark mode={mode.name} size={72} off={!mode.open} />
        <div><h2 style={{ paddingRight: 40 }}>{mode.name}</h2><p className="sub" style={{ marginTop: 2 }}>{mode.line}</p></div>
      </div>
      <dl className="lb-terms">{mode.rules.map((r, i) => <div key={r}><dt>{i + 1}</dt><dd>{r}</dd></div>)}</dl>
      {!mode.open ? (
        <>
          <p className="sub" style={{ marginBottom: 10 }}>Opens at level {mode.at}. You are level {climb.level}.</p>
          <Fill v={Math.min(1, needXp > 0 ? climb.xp / needXp : 1)} tone="#ffc53d" />
          <div className="lb-acts" style={{ marginTop: 20 }}>
            <button type="button" className="lb-btn main" onClick={() => navigate("/missions?tab=season")}>See the season road</button>
          </div>
        </>
      ) : (
        <>
          {ladder ? (
            <>
              <p className="sub">Step {play.ladder.step + 1} of {play.ladder.of}{play.ladder.best > 0 ? `. Your best: ${play.ladder.best}` : ""}</p>
              <ol className="cx-steps" aria-label="The ladder">
                {play.ladder.order.map((k, i) => {
                  const o = byKey(k);
                  return (
                    <li key={k} className={i < play.ladder.step ? "done" : i === play.ladder.step ? "now" : ""}>
                      {o && <img src={o.avatarUrl} alt="" loading="lazy" decoding="async" />}
                      <span>{o?.nickname ?? k}</span>
                    </li>
                  );
                })}
              </ol>
            </>
          ) : (
            <>
              <p className="sub">Pick your AI player</p>
              <div className="cx-pick" role="group" aria-label="AI players">
                {opponents.map((o) => (
                  <button key={o.key} type="button" aria-pressed={o.key === picked} onClick={() => setPicked(o.key)}>
                    <img src={o.avatarUrl} alt="" loading="lazy" decoding="async" />
                    {o.nickname}
                    <small>{o.levelLabel}</small>
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="lb-acts">
            <button type="button" className="lb-btn main" disabled={!opponent} onClick={() => opponent && onStart(opponent)}>
              {ladder && opponent ? `Play ${opponent.nickname}` : `Play ${mode.name}`}
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
};

export default PlaySection;
