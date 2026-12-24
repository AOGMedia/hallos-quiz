import { useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import type { QuizNote } from "@/lib/api/inbox";
import { BellArt, NoteArt } from "./art";
import { ago, dayOf, kindOf } from "./kinds";

type Filter = "all" | "unread" | "challenges" | "money";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "challenges", label: "Challenges" },
  { id: "money", label: "Money" },
];

interface InboxProps {
  notes: QuizNote[];
  unread: number;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  onOpen: (note: QuizNote) => void;
  onReadAll: () => void;
  onSettings: () => void;
  onClose: () => void;
}

/** The list behind the bell: a panel under it on big screens, a sheet from the bottom on phones. */
const Inbox = ({ notes, unread, loading, failed, onRetry, onOpen, onReadAll, onSettings, onClose }: InboxProps) => {
  const [filter, setFilter] = useState<Filter>("all");
  const card = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const now = Date.now();

  const days = useMemo(() => {
    const shown = notes.filter((x) => filter === "all" || (filter === "unread" ? !x.read : kindOf(x).group === filter));
    const out: { day: string; items: QuizNote[] }[] = [];
    for (const x of shown) {
      const d = dayOf(x.createdAt, now);
      const last = out[out.length - 1];
      if (last?.day === d) last.items.push(x); else out.push({ day: d, items: [x] });
    }
    return out;
  }, [notes, filter, now]);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    card.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close.current();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  return (
    <div className="lb nt-wrap" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={card} className="nt-inbox" role="dialog" aria-label="Notifications" tabIndex={-1}>
        <header>
          <h2>Notifications{unread > 0 && <span className="lb-num">{unread > 99 ? "99+" : unread}</span>}</h2>
          <button className="lb-icon" onClick={onClose} aria-label="Close"><X className="w-5 h-5" /></button>
        </header>
        <div className="bar">
          <div className="lb-chips">
            {FILTERS.map((f) => (
              <button key={f.id} className="lb-chip" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>{f.label}</button>
            ))}
          </div>
        </div>
        <div className="list" aria-busy={loading}>
          {loading && notes.length === 0 ? (
            <div className="nt-wait" aria-label="Loading">{[0, 1, 2].map((i) => <span key={i} />)}</div>
          ) : failed && notes.length === 0 ? (
            <div className="nt-empty">
              <BellArt />
              <b>Couldn’t load your notifications</b>
              <p>Check your connection and try again.</p>
              <button className="lb-btn" onClick={onRetry}>Try again</button>
            </div>
          ) : days.length === 0 ? (
            <div className="nt-empty">
              <BellArt />
              <b>{filter === "unread" ? "All caught up" : "Nothing here yet"}</b>
              <p>{filter === "unread" ? "You’ve read everything. New ones show up here the moment they happen." : "Missed challenges, wins and tournament news will show up here."}</p>
            </div>
          ) : days.map((d) => (
            <section key={d.day}>
              <h3>{d.day}</h3>
              {d.items.map((x) => {
                const k = kindOf(x);
                return (
                  <button key={x.id} className={`nt-note ${x.read ? "" : "new"}`} onClick={() => onOpen(x)}>
                    <span className="art"><NoteArt art={k.art} /></span>
                    <span className="txt">
                      <b>{x.title}</b>
                      {x.body && <small>{x.body}</small>}
                      {!x.read && x.url && <em>{k.action}</em>}
                    </span>
                    <span className="when lb-num">{ago(x.createdAt, now)}</span>
                  </button>
                );
              })}
            </section>
          ))}
        </div>
        <footer>
          <button className="nt-link" disabled={!unread} onClick={onReadAll}>Mark all as read</button>
          <button className="nt-link" onClick={onSettings}>Settings</button>
        </footer>
      </div>
    </div>
  );
};

export default Inbox;
