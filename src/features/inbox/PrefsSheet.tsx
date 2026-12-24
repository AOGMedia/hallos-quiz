import Sheet from "@/features/shared/Sheet";
import type { NoteGroup } from "@/lib/api/inbox";
import { BellArt } from "./art";
import { PREF_ROWS } from "./kinds";
import { useNotePrefs, useSavePrefs } from "./useInbox";

const WAYS = [
  { id: "app", label: "In app" },
  { id: "email", label: "Email" },
] as const;

/** What reaches you, in the app and by email. Each switch saves as you tap it. */
const PrefsSheet = ({ onClose }: { onClose: () => void }) => {
  const prefs = useNotePrefs(true);
  const save = useSavePrefs();
  const flip = (group: NoteGroup, way: "app" | "email") => {
    const now = prefs.data?.[group]?.[way];
    if (typeof now === "boolean") save.mutate({ [group]: { [way]: !now } } as never);
  };

  return (
    <Sheet title="Notifications" lead="Choose what reaches you. Challenges still ring while you’re in the app." onClose={onClose}>
      {prefs.isError ? (
        <div className="nt-empty">
          <BellArt size={96} />
          <b>Couldn’t load your settings</b>
          <p>Check your connection and try again.</p>
          <button className="lb-btn" onClick={() => prefs.refetch()}>Try again</button>
        </div>
      ) : (
        <div className="nt-prefs" aria-busy={prefs.isLoading}>
          <div className="head"><span /><span>In app</span><span>Email</span></div>
          {PREF_ROWS.map((r) => (
            <div key={r.id} className="row">
              <span><b>{r.name}</b><small>{r.line}</small></span>
              {WAYS.map((w) => (
                <button
                  key={w.id}
                  className="nt-switch"
                  role="switch"
                  disabled={!prefs.data}
                  aria-checked={!!prefs.data?.[r.id]?.[w.id]}
                  aria-label={`${r.name}, ${w.label}`}
                  onClick={() => flip(r.id, w.id)}
                ><i /></button>
              ))}
            </div>
          ))}
        </div>
      )}
      <p className="sh-hint no" role="alert">{save.isError ? "That didn’t save. Please try again." : ""}</p>
      <div className="lb-acts"><button className="lb-btn main" onClick={onClose}>Done</button></div>
    </Sheet>
  );
};

export default PrefsSheet;
