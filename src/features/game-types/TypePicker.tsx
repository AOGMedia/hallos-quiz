import { Padlock } from "@/features/climb/art";
import { sounds } from "@/features/face-off/sounds";
import { TypeMark } from "./marks";
import { TYPES, isType, type TypeId } from "./model";
import { usePairTypes } from "./api";
import "./types.css";

interface TypePickerProps {
  value: TypeId | null;
  onPick: (type: TypeId | null) => void;
  /** The other player. Both must have reached a type's level to play it. */
  them: { userId: number; name: string };
}

/**
 * "Type of game" in the challenge window: Normal, or one of the special types.
 * Each opens at the level the season road says, for BOTH players (the server
 * checks it too). Shows nothing until the server has answered, or when it has
 * them switched off, so the window is then exactly as it was.
 */
const TypePicker = ({ value, onPick, them }: TypePickerProps) => {
  const { data } = usePairTypes(them.userId);
  const types = data && !data.off ? data.types.filter((t) => isType(t.id)) : [];
  if (!types.length) return null;
  const picked = value ? types.find((t) => t.id === value) : null;
  const choose = (t: TypeId | null) => {
    if (t === value) return;
    sounds.hop();
    onPick(t);
  };

  return (
    <div className="lb-part">
      <div className="top"><h3>Type of game</h3></div>
      <div className="gt-pick" role="radiogroup" aria-label="Type of game">
        <button type="button" role="radio" aria-checked={value === null} className="gt-tile" data-type="normal" onClick={() => choose(null)}>
          <span className="gt-art"><TypeMark type={null} size={52} /></span>
          <b>Normal</b>
        </button>
        {types.map((t) => {
          const id = t.id;
          // Locked for you: your level. Open for you but not for them: their name.
          const open = t.mine && t.theirs;
          const why = !t.mine ? `Level ${t.at}` : `${them.name}: level ${t.at}`;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={value === id}
              aria-disabled={!open}
              className={`gt-tile${open ? "" : " off"}`}
              data-type={id}
              onClick={() => open && choose(id)}
              aria-label={open ? undefined : !t.mine ? `${TYPES[id].name}, opens for you at level ${t.at}` : `${TYPES[id].name}, ${them.name} hasn't reached level ${t.at} yet`}
            >
              <span className="gt-art"><TypeMark type={id} size={52} off={!open} />{!open && <span className="gt-lock"><Padlock size={12} tone="#2a1d00" /></span>}</span>
              <b>{TYPES[id].name}</b>
              {!open && <small>{why}</small>}
            </button>
          );
        })}
      </div>
      {/* Keyed so the rules slide in fresh for each pick. */}
      <ul className="gt-rules" key={value ?? "normal"} aria-live="polite">
        {(picked ? picked.rules : ["10 questions", "10 seconds each", "Points on it if you like"]).map((r) => <li key={r}>{r}</li>)}
      </ul>
    </div>
  );
};

export default TypePicker;
