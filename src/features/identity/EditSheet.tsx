import { useEffect, useMemo, useRef, useState } from "react";
import { Lock, X } from "lucide-react";
import Face from "@/features/face-off/Face";
import { useNicknameCheck, useUpdateQuizProfile } from "@/hooks/useQuizProfile";
import { DICEBEAR_STYLES, type DiceBearStyle, type QuizProfile } from "@/lib/api/quizProfile";
import { daysUntilNicknameChange, NICKNAME_RULE, pictureChoices, STYLE_NAMES, styleOf, withCurrent } from "./identity";
import Picture from "./Picture";
import PictureBrowser from "./PictureBrowser";

interface EditSheetProps {
  profile: QuizProfile & { nicknameChangedAt?: string | null };
  onClose: () => void;
  onSaved: () => void;
}

/** Nickname and picture, in the same window frame as a challenge. */
const EditSheet = ({ profile, onClose, onSaved }: EditSheetProps) => {
  const card = useRef<HTMLDivElement>(null);
  const [nickname, setNickname] = useState(profile.nickname);
  const [style, setStyle] = useState<DiceBearStyle>(styleOf(profile.avatarUrl));
  const [avatar, setAvatar] = useState(profile.avatarUrl);
  const [browsing, setBrowsing] = useState(false);
  const behind = useRef(false); // the character window is on top, so Escape is for that one
  behind.current = browsing;

  const lockedDays = daysUntilNicknameChange(profile.nicknameChangedAt);
  const changed = nickname.trim() !== profile.nickname;
  const valid = NICKNAME_RULE.test(nickname.trim());
  const { data: check, isFetching } = useNicknameCheck(changed && valid && !lockedDays ? nickname.trim() : "");
  const { mutate: save, isPending, error } = useUpdateQuizProfile(profile.userId);

  const choices = useMemo(() => {
    const offered = pictureChoices(nickname.trim() || profile.nickname, style);
    return styleOf(avatar) === style ? withCurrent(offered, avatar) : offered;
  }, [nickname, style, avatar, profile.nickname]);

  const hint = lockedDays
    ? null
    : !valid
    ? { tone: "no", text: nickname.trim().length < 3 ? "At least 3 characters" : "Letters, numbers and _ only, up to 30" }
    : !changed
    ? { tone: "", text: "Your current nickname" }
    : isFetching || !check
    ? { tone: "", text: "Checking..." }
    : check.available
    ? { tone: "ok", text: `${nickname.trim()} is free` }
    : { tone: "no", text: `${nickname.trim()} is taken. Try another one` };

  const nameOk = lockedDays || !changed || (valid && check?.available === true && !isFetching);
  const somethingChanged = (changed && !lockedDays) || avatar !== profile.avatarUrl;
  const canSave = !!nameOk && somethingChanged && !isPending;

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    card.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !behind.current && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      before?.focus?.({ preventScroll: true });
    };
  }, [onClose]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    const payload: { nickname?: string; avatarUrl: string } = { avatarUrl: avatar };
    if (changed && !lockedDays) payload.nickname = nickname.trim();
    save(payload, { onSuccess: onSaved });
  };

  return (
    <div className="lb lb-sheet idn" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={card} className="lb-card" role="dialog" aria-modal="true" aria-label="Edit your game identity" tabIndex={-1}>
        <form onSubmit={submit}>
          <div className="idn-top">
            <button type="button" className="lb-icon idn-x" onClick={onClose} aria-label="Close"><X className="w-5 h-5" /></button>
            <div className="pv"><Face name={nickname || profile.nickname} avatar={avatar} side="you" /></div>
            <div>
              <h2 className="lb-cut">{(lockedDays ? profile.nickname : nickname.trim()) || profile.nickname}</h2>
              <p>This is how you show up in the lobby and in matches.</p>
            </div>
          </div>
          <div className="lb-body">
            <h3>Nickname</h3>
            {lockedDays ? (
              <div className="idn-lock">
                <Lock className="w-5 h-5" />
                <p><b>You can change it again in {lockedDays} {lockedDays === 1 ? "day" : "days"}</b>Nicknames can change once every two weeks, so people can find you.</p>
              </div>
            ) : (
              <>
                <label className="lb-field idn-name">
                  <input value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={30} autoComplete="off" aria-label="Nickname" aria-describedby="idn-hint" />
                </label>
                <p id="idn-hint" className={`idn-hint ${hint?.tone ?? ""}`} aria-live="polite">{hint?.text}</p>
              </>
            )}

            <div className="pb-head"><h3>Picture</h3><button type="button" className="pb-open" onClick={() => setBrowsing(true)}>Browse all</button></div>
            <div className="lb-chips idn-styles" role="group" aria-label="Picture style">
              {DICEBEAR_STYLES.map((s) => (
                <button type="button" key={s} className="lb-chip" aria-pressed={style === s} onClick={() => setStyle(s)}>
                  {STYLE_NAMES[s]}
                </button>
              ))}
            </div>
            <div className="idn-faces" role="group" aria-label="Pictures">
              {choices.map((url, i) => (
                <button type="button" key={url} aria-pressed={avatar === url} aria-label={`Picture ${i + 1}`} onClick={() => setAvatar(url)}>
                  <Picture src={url} />
                </button>
              ))}
            </div>

            {error && <p className="idn-hint no" role="alert">{(error as Error).message || "That didn't save. Try again."}</p>}
            <button type="submit" className="lb-btn main idn-save" disabled={!canSave}>
              {isPending ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
      {browsing && (
        <PictureBrowser
          name={nickname || profile.nickname}
          current={avatar}
          onPick={(url) => { setAvatar(url); setStyle(styleOf(url)); }}
          onClose={() => setBrowsing(false)}
        />
      )}
    </div>
  );
};

export default EditSheet;
