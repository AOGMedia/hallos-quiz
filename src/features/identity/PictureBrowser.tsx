import { useState } from "react";
import Face from "@/features/face-off/Face";
import Sheet from "@/features/shared/Sheet";
import { DICEBEAR_STYLES, type DiceBearStyle } from "@/lib/api/quizProfile";
import { allPictures, STYLE_NAMES, styleOf } from "./identity";
import Picture from "./Picture";
import "./pictures.css";

const AT_ONCE = 24;

interface PictureBrowserProps {
  /** Shown while a picture loads or can't. */
  name: string;
  current: string;
  onPick: (avatar: string) => void;
  onClose: () => void;
}

/** Every character in every style, some at a time. */
const PictureBrowser = ({ name, current, onPick, onClose }: PictureBrowserProps) => {
  const [style, setStyle] = useState<DiceBearStyle>(styleOf(current));
  const [chosen, setChosen] = useState(current);
  const [shown, setShown] = useState(AT_ONCE);
  const all = allPictures(style);

  return (
    <Sheet title="All characters" onClose={onClose}>
      <div className="pb">
        <div className="lb-chips" role="group" aria-label="Character style">
          {DICEBEAR_STYLES.map((s) => (
            <button type="button" key={s} className="lb-chip" aria-pressed={style === s} onClick={() => { setStyle(s); setShown(AT_ONCE); }}>{STYLE_NAMES[s]}</button>
          ))}
        </div>
        <div className="pb-all" role="group" aria-label="Characters">
          {all.slice(0, shown).map((url, i) => (
            <button type="button" key={url} aria-pressed={chosen === url} aria-label={`Character ${i + 1}`} onClick={() => setChosen(url)}>
              <Picture src={url} />
            </button>
          ))}
        </div>
        {shown < all.length && <button type="button" className="lb-btn pb-more" onClick={() => setShown((n) => n + AT_ONCE)}>Show more</button>}
        <div className="pb-use">
          <div className="pic"><Face name={name || "?"} avatar={chosen} side="you" /></div>
          <button type="button" className="lb-btn main" onClick={() => { onPick(chosen); onClose(); }}>Use this character</button>
        </div>
      </div>
    </Sheet>
  );
};

export default PictureBrowser;
