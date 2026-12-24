import { useState } from "react";
import { Check, X } from "lucide-react";
import Face from "@/features/face-off/Face";
import { WELCOME_MP } from "@/features/guide/content";
import { NICKNAME_RULE, starterPictures, STYLE_NAMES, styleOf, withCurrent } from "@/features/identity/identity";
import Picture from "@/features/identity/Picture";
import PictureBrowser from "@/features/identity/PictureBrowser";
import { useNicknameCheck, useRegisterQuiz } from "@/hooks/useQuizProfile";
import { DICEBEAR_STYLES } from "@/lib/api/quizProfile";
import { NOTICES, useExistingPlayer, type Notice } from "./useExistingPlayer";
import { goSignIn } from "@/lib/auth/signIn";

export interface NewPlayer {
  name: string;
  avatar: string;
  mp: unknown;
}

interface MakePlayerProps {
  /** Something to say from the start, when they came here looking for their player. */
  notice?: Notice;
  onMade: (player: NewPlayer) => void;
  onFound: () => void;
}

const TERMS = "https://www.hallos.net/terms";
const PRIVACY = "https://www.hallos.net/privacy";

/** Why saving failed, in words that help. */
const saveProblem = (err: unknown) => {
  const { status, message } = err as { status?: number; message?: string };
  if (!status) return "That didn't save. Check your connection and try again.";
  return status >= 500 || !message ? "That didn't save. Please try again." : message;
};

/** Nickname, picture and terms, with the player taking shape beside them. */
const MakePlayer = ({ notice, onMade, onFound }: MakePlayerProps) => {
  const [typed, setTyped] = useState("");
  const [avatar, setAvatar] = useState(() => starterPictures("avataaars")[0]);
  const [browsing, setBrowsing] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [problem, setProblem] = useState(notice ? NOTICES[notice] : "");

  const name = typed.trim();
  const valid = NICKNAME_RULE.test(name);
  const { data, isFetching, isError, refetch } = useNicknameCheck(valid ? name : "");
  // The answer trails the typing, so make sure it's about this name.
  const free = valid && !isFetching && data?.nickname === name ? data.available : null;

  const { mutate: register, isPending } = useRegisterQuiz();
  const { find, looking } = useExistingPlayer();

  const style = styleOf(avatar);
  const pictures = withCurrent(starterPictures(style), avatar);
  const canSave = free === true && agreed && !isPending && !looking;

  const hint: { tone?: "ok" | "no"; text: string; retry?: boolean } = !name
    ? { text: "Letters, numbers and _ only" }
    : /\W/.test(name)
    ? { tone: "no", text: "Letters, numbers and _ only. No spaces." }
    : !valid
    ? { text: "At least 3 characters" }
    : free === true
    ? { tone: "ok", text: `${name} is free` }
    : free === false
    ? { tone: "no", text: `${name} is taken. Try another one.` }
    : isError && !isFetching
    ? { tone: "no", text: "We couldn't check that name.", retry: true }
    : { text: "Checking..." };

  const goToLobby = async () => {
    setProblem("");
    const result = await find();
    if (result === "found") onFound();
    else setProblem(NOTICES[result]);
    // Nothing to do here when signed out: go and sign in, then come back to the lobby.
    if (result === "signedOut") goSignIn("/lobby");
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    setProblem("");
    register({ nickname: name, avatarUrl: avatar }, {
      onSuccess: (made) => onMade({ name: made.nickname ?? name, avatar: made.avatarUrl ?? avatar, mp: made.balance }),
      onError: (err) => {
        // They already have a player (from another device, or a save whose
        // answer got lost on the way back): take them to it.
        if (/already credited/i.test((err as Error).message)) void goToLobby();
        else setProblem(saveProblem(err));
      },
    });
  };

  return (
    <div className="ob-make">
      <div className="por">
        <div className="pic" key={avatar}><Face name={name || "?"} avatar={avatar} side="you" /></div>
        <div className="plate"><h2 className={name.length > 10 ? "long" : ""}>{name || "Your name"}</h2><p>Ready to play</p></div>
      </div>
      <form onSubmit={save} noValidate>
        <h1>Make your player</h1>
        <p className="lead">This is who people play against. You get <b className="gold">{WELCOME_MP} MP</b> to start.</p>

        <label className="t" htmlFor="ob-name">Nickname</label>
        <div className="lb-field">
          <input id="ob-name" value={typed} onChange={(e) => { setTyped(e.target.value); setProblem(""); }} maxLength={30}
            placeholder="Pick a nickname" autoComplete="off" autoCapitalize="off" spellCheck={false} aria-describedby="ob-hint" aria-invalid={hint.tone === "no"} />
          {hint.tone === "ok" && <Check className="w-6 h-6 ok" aria-hidden="true" />}
          {hint.tone === "no" && <X className="w-6 h-6 no" aria-hidden="true" />}
        </div>
        <p id="ob-hint" className={`hint ${hint.tone ?? ""}`} aria-live="polite">
          {hint.text}{hint.retry && <> <button type="button" onClick={() => refetch()}>Try again</button></>}
        </p>

        <div className="pb-head"><h3>Picture</h3><button type="button" className="pb-open" onClick={() => setBrowsing(true)}>Browse all</button></div>
        <div className="lb-chips" role="group" aria-label="Picture style">
          {DICEBEAR_STYLES.map((s) => (
            <button type="button" key={s} className="lb-chip" aria-pressed={style === s} onClick={() => s !== style && setAvatar(starterPictures(s)[0])}>{STYLE_NAMES[s]}</button>
          ))}
        </div>
        <div className="faces" role="group" aria-label="Pictures">
          {pictures.map((url, i) => (
            <button type="button" key={url} aria-pressed={avatar === url} aria-label={`Picture ${i + 1}`} onClick={() => setAvatar(url)}>
              <Picture src={url} />
            </button>
          ))}
        </div>

        <label className="agree">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          <span>
            I agree to the <a href={TERMS} target="_blank" rel="noopener noreferrer">terms of use</a> and{" "}
            <a href={PRIVACY} target="_blank" rel="noopener noreferrer">privacy policy</a>
          </span>
        </label>

        <div role="alert">{problem && <p className="lb-oops">{problem}</p>}</div>
        <button type="submit" className="lb-btn main" disabled={!canSave}>{isPending ? "Setting up..." : "Start playing"}</button>
        <p className="why">{free && !agreed ? "Tick the box above to start" : ""}</p>
        <button type="button" className="ob-link" onClick={goToLobby} disabled={looking || isPending}>
          {looking ? "Looking for your player..." : <>Already have a player? <b>Go to the lobby</b></>}
        </button>
      </form>
      {browsing && <PictureBrowser name={name} current={avatar} onPick={setAvatar} onClose={() => setBrowsing(false)} />}
    </div>
  );
};

export default MakePlayer;
