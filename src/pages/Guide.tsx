import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Check } from "lucide-react";
import { avatars } from "@/data/gameData";
import { aiAvatar } from "@/features/ai-opponents/avatars";
import Face from "@/features/face-off/Face";
import TryQuestion from "@/features/guide/TryQuestion";
import Tournaments from "@/features/guide/Tournaments";
import { MONEY, PLACES, POINTS, SAMPLE_NOTES, SECTIONS, UPDATES, WELCOME_MP } from "@/features/guide/content";
import { Chest, Flame } from "@/features/climb/art";
import { Seg } from "@/features/climb/ui";
import { cardImg } from "@/features/climb/cards";
import { useHasAlbum, useHasPlay } from "@/features/climb/useClimb";
import "@/features/climb/climb.css";
import PrefsSheet from "@/features/inbox/PrefsSheet";
import { NoteArt } from "@/features/inbox/art";
import { kindOf } from "@/features/inbox/kinds";
import { ClubLook } from "@/features/clubs/ClubSheet";
import { CLUBS } from "@/features/clubs/model";
import { useQuizProfileStore } from "@/store/quizProfileStore";
import { MIN_WITHDRAW } from "@/data/walletData";
import { formatMP } from "@/lib/helpers/formatMP";
import "@/features/lobby/lobby.css";
import "@/features/shared/shared.css";
import "@/features/inbox/inbox.css";
import "@/features/guide/guide.css";

const AI_LEVELS = [
  { name: "Rookie", text: "Good for warming up", face: aiAvatar("leo") },
  { name: "Pro", text: "Gives you a real match", face: aiAvatar("kemi") },
  { name: "Genius", text: "The hardest to beat", face: aiAvatar("chidi") },
];

const Section = ({ id, title, lead, children }: { id: string; title: string; lead: string; children: ReactNode }) => (
  <section className="gd-sec" id={`guide-${id}`}>
    <h2>{title}</h2>
    <p className="s">{lead}</p>
    {children}
  </section>
);

const Facts = ({ items }: { items: string[] }) => (
  <ul className="gd-facts">{items.map((t) => <li key={t}><Check className="w-5 h-5" aria-hidden="true" /><span>{t}</span></li>)}</ul>
);

const Guide = () => {
  const navigate = useNavigate();
  // The album entry shows only once the server has it.
  const hasAlbum = useHasAlbum();
  const hasPlay = useHasPlay();
  const [prefs, setPrefs] = useState(false);
  const profile = useQuizProfileStore((s) => s.profile);
  const you = <Face name={profile?.nickname || "You"} avatar={profile?.avatarUrl || avatars[0]} side="you" />;

  const jump = (id: string) => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(`guide-${id}`)?.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
  };

  return (
    <main className="lb lb-main gd">
      <div className="lb-in">
        <div className="pg-title"><h1>Guide</h1><p>How the game works</p></div>

        <TryQuestion />

        <nav className="lb-chips gd-jump" aria-label="In this guide">
          {SECTIONS.map((s) => <button key={s.id} className="lb-chip" onClick={() => jump(s.id)}>{s.label}</button>)}
        </nav>

        <Section id="new" title="What's new" lead="The latest changes to the game, newest first.">
          {UPDATES.filter((u) => (u.id !== "album" || hasAlbum) && (u.id !== "play" || hasPlay)).map((u) => (
            <article key={u.id} className="gd-new">
              <div className="gd-new-txt">
                <small className="lb-num">{u.when}</small>
                <h3>{u.title}</h3>
                <p>{u.lead}</p>
                <Facts items={u.facts} />
                {u.id === "notifications" && <button className="lb-btn gd-open" onClick={() => setPrefs(true)}>Notification settings</button>}
                {u.id === "clubs" && <button className="lb-btn gd-open" onClick={() => navigate("/lobby?club=1")}>See the clubs</button>}
                {u.id === "missions" && <button className="lb-btn gd-open" onClick={() => navigate("/missions")}>See your missions</button>}
                {u.id === "album" && <button className="lb-btn gd-open" onClick={() => navigate("/missions?tab=album")}>See your album</button>}
                {u.id === "play" && <button className="lb-btn gd-open" onClick={() => navigate("/lobby")}>Go to the lobby</button>}
              </div>
              {u.id === "album" && (
                <div className="gd-album" aria-hidden="true">
                  {(["zara", "riku", "wren", "ivy"] as const).map((id, i) => (
                    <img key={id} src={cardImg(id)} alt="" loading="lazy" style={{ borderBottom: `4px solid ${["#a9b4dc", "#1fbf6b", "#b794ff", "#ffc53d"][i]}` }} />
                  ))}
                </div>
              )}
              {u.id === "missions" && (
                <div className="gd-climb" aria-hidden="true">
                  <div className="cx-plate hot"><span className="big lb-num">5<small>day streak</small></span><span className="lbl">Safe for today</span><span className="art"><Flame size={40} /></span></div>
                  <div className="cx-plate"><span className="big lb-num">2<small>of 3 missions</small></span><span className="lbl">1 left today</span><Seg n={2} of={3} tone="#1fbf6b" /></div>
                  <div className="cx-plate chest ready"><span className="big word">Chest ready</span><span className="lbl">Tap to open</span><span className="art"><Chest size={50} /></span></div>
                </div>
              )}
              {u.id === "clubs" && (
                <div className="gd-clubs" aria-hidden="true">
                  {CLUBS.map((c) => (
                    <div key={c.id}>
                      <ClubLook id={c.id} name={profile?.nickname || "You"} avatar={profile?.avatarUrl || avatars[0]} />
                      <small className="lb-num">Hold {c.at.toLocaleString("en")} MP</small>
                    </div>
                  ))}
                </div>
              )}
              {u.id === "notifications" && (
                <div className="gd-new-pic" aria-hidden="true">
                  <div className="gd-bell-head"><b>Notifications</b><span className="lb-num">2</span></div>
                  {SAMPLE_NOTES.map((x) => {
                    const k = kindOf(x);
                    return (
                      <div key={x.id} className={`nt-note ${x.read ? "" : "new"}`}>
                        <span className="art"><NoteArt art={k.art} /></span>
                        <span className="txt"><b>{x.title}</b><small>{x.body}</small>{!x.read && <em>{k.action}</em>}</span>
                        <span className="when lb-num">{x.read ? "2h" : "Now"}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </article>
          ))}
        </Section>

        <Section
          id="points"
          title="Harder questions are worth more"
          lead={`You and your opponent get the same questions. Every right answer scores, and answering within ${POINTS.fastSeconds} seconds adds ${POINTS.fast}.`}
        >
          <div className="gd-score">
            <div><b className="lb-num">{POINTS.easy}</b>Easy</div>
            <div><b className="lb-num">{POINTS.medium}</b>Medium</div>
            <div><b className="lb-num">{POINTS.hard}</b>Hard</div>
            <div><b className="lb-num">+{POINTS.fast}</b>Within {POINTS.fastSeconds} seconds</div>
          </div>
          <Facts items={[
            "A wrong answer scores nothing, but it never takes points away.",
            "Finish level? Whoever answered faster in total wins.",
          ]} />
        </Section>

        <Section
          id="winner"
          title="The winner takes it all"
          lead="Both players put in the same Morgan Points. Win and you get both halves, with nothing taken off."
        >
          <div className="gd-pot">
            <div><div className="f">{you}</div><b className="lb-num">100 MP</b><span>You put in</span></div>
            <i aria-hidden="true">+</i>
            <div><div className="f"><img src={avatars[5]} alt="" loading="lazy" /></div><b className="lb-num">100 MP</b><span>They put in</span></div>
            <i className="eq" aria-hidden="true">=</i>
            <div className="win"><div className="f">{you}</div><b className="lb-num">200 MP</b><span>Winner gets</span></div>
          </div>
          <Facts items={[
            "If they turn your challenge down, your MP comes back.",
            "Leaving a match early counts as losing it.",
          ]} />
        </Section>

        <Section
          id="morgan"
          title="Morgan Points are worth real money"
          lead={`You start with ${WELCOME_MP} MP free. Buy more from your Hallos wallet, and move them back out once you have ${formatMP(MIN_WITHDRAW)}.`}
        >
          <div className="gd-money">{MONEY.map((m) => <div key={m.small}><b className="lb-num">{m.big}</b><span>{m.small}</span></div>)}</div>
          <button className="lb-btn gd-open" onClick={() => navigate("/wallet")}>Open Morgan Wallet</button>
        </Section>

        <Section
          id="tournaments"
          title="Four kinds of tournament"
          lead="Register before it closes and your entry joins the prize pool. When your match starts we take you straight in, so you can keep using the app until then."
        >
          <Tournaments />
        </Section>

        <Section
          id="ai"
          title="Nobody around? Play the AI"
          lead="AI players wait in the lobby, from Rookie to Genius. Games against them are free, so no Morgan Points move, and they never touch your record or the leaderboard."
        >
          <div className="gd-ai">
            {AI_LEVELS.map((l) => (
              <div key={l.name}><span className="f"><img src={l.face} alt="" loading="lazy" /></span><p><b>{l.name}</b>{l.text}</p></div>
            ))}
          </div>
        </Section>

        <Section id="around" title="Find your way" lead="Every screen, and what it is for.">
          <div className="gd-map">
            {PLACES.map(({ to, name, text, Icon }) => (
              <button key={to} onClick={() => navigate(to)}><Icon className="w-5 h-5" aria-hidden="true" /><b>{name}</b><span>{text}</span></button>
            ))}
          </div>
        </Section>
      </div>
      {prefs && <PrefsSheet onClose={() => setPrefs(false)} />}
    </main>
  );
};

export default Guide;
