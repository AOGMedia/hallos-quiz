import { useCallback, useState } from "react";
import { Bell } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { QuizNote } from "@/lib/api/inbox";
import { soundEngine } from "@/lib/soundEngine";
import { buzz } from "@/features/face-off/sounds";
import Inbox from "./Inbox";
import Ping from "./Ping";
import PrefsSheet from "./PrefsSheet";
import { safeRoute } from "./kinds";
import { useMarkRead, useNotePush, useNotes, useUnreadNotes } from "./useInbox";
import "@/features/lobby/lobby.css";
import "./inbox.css";

/** A soft two-note chime: quieter than the challenge ring, which stays the loud one. */
const chime = () => {
  soundEngine.tone({ hz: 880, secs: 0.12, wave: "sine", volume: 0.06 });
  soundEngine.tone({ hz: 1320, at: 0.1, secs: 0.22, wave: "sine", volume: 0.05 });
};

/**
 * The bell in the top bar: its count, the list behind it, the settings, and
 * the slide-in for something new. It lives in the app shell only, so it never
 * shows (or pings) during a game.
 */
const NotificationBell = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState(false);
  const [ping, setPing] = useState<QuizNote | null>(null);
  const [ring, setRing] = useState(0);

  const unread = useUnreadNotes();
  const list = useNotes(open);
  const markRead = useMarkRead();
  const count = Math.max(0, unread.data ?? 0);

  useNotePush(useCallback((note: QuizNote) => {
    setRing((n) => n + 1);
    chime();
    buzz(30);
    setPing((shown) => (open ? shown : note));
  }, [open]));

  const openNote = (note: QuizNote) => {
    if (!note.read) markRead.mutate([note.id]);
    const to = safeRoute(note.url);
    setPing(null);
    if (to) {
      setOpen(false);
      navigate(to);
    }
  };

  return (
    <>
      <button
        className={`shell-bell nt-bell ${ring ? "ring" : ""}`}
        data-n={count > 99 ? "99+" : count}
        aria-label={count ? `Notifications, ${count} unread` : "Notifications"}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => { setPing(null); setOpen((o) => !o); }}
      >
        <span className="nt-ico" key={ring}><Bell className="w-5 h-5" /></span>
      </button>

      {open && (
        <Inbox
          notes={list.data?.items ?? []}
          unread={count}
          loading={list.isLoading}
          failed={list.isError}
          onRetry={() => list.refetch()}
          onOpen={openNote}
          onReadAll={() => markRead.mutate(undefined)}
          onSettings={() => { setOpen(false); setPrefs(true); }}
          onClose={() => setOpen(false)}
        />
      )}
      {ping && !open && <Ping note={ping} onOpen={() => openNote(ping)} onGone={() => setPing(null)} />}
      {prefs && <PrefsSheet onClose={() => setPrefs(false)} />}
    </>
  );
};

export default NotificationBell;
