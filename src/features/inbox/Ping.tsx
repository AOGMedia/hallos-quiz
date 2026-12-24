import { useEffect, useRef } from "react";
import type { QuizNote } from "@/lib/api/inbox";
import { NoteArt } from "./art";
import { kindOf } from "./kinds";

/** A new one sliding in at the top while you're elsewhere in the app. Goes by itself after 5 seconds. */
const Ping = ({ note, onOpen, onGone }: { note: QuizNote; onOpen: () => void; onGone: () => void }) => {
  const gone = useRef(onGone);
  gone.current = onGone;
  useEffect(() => {
    const t = window.setTimeout(() => gone.current(), 5000);
    return () => window.clearTimeout(t);
  }, [note.id]);
  const k = kindOf(note);
  return (
    <button className="nt-ping" onClick={onOpen} role="status">
      <span className="art"><NoteArt art={k.art} /></span>
      <span className="txt"><b>{note.title}</b>{note.body && <small>{note.body}</small>}</span>
      {note.url && <span className="go">{k.action}</span>}
    </button>
  );
};

export default Ping;
