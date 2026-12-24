import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { getNotePrefs, getNotes, getUnreadNotes, markNotesRead, saveNotePrefs, type NotePage, type NotePrefs, type QuizNote } from "@/lib/api/inbox";
import { onQuizNotificationScoped } from "@/lib/socket/inboxEvents";

export const INBOX_KEYS = {
  unread: ["quiz-inbox", "unread"] as const,
  list: ["quiz-inbox", "list"] as const,
  prefs: ["quiz-inbox", "prefs"] as const,
};

/**
 * The bell's count. Fetched when the bell appears (the app opening, or coming
 * back from a game, where the bell isn't shown and so can't hear pushes) and
 * when the tab comes back into focus; moved by live pushes and by the
 * person's own taps. Never on a timer: the server tells us when something happens.
 */
export const useUnreadNotes = () =>
  useQuery({
    queryKey: INBOX_KEYS.unread,
    queryFn: getUnreadNotes,
    staleTime: 30_000,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    retry: false,
  });

/** The list, loaded each time the panel opens (it shows what's cached meanwhile). */
export const useNotes = (open: boolean) =>
  useQuery({
    queryKey: INBOX_KEYS.list,
    queryFn: () => getNotes(),
    enabled: open,
    staleTime: 0,
    retry: 1,
  });

/** Puts a pushed notification at the top of the list and adds one to the count, without asking the server. */
export const addPushed = (qc: QueryClient, note: QuizNote) => {
  let fresh = true;
  qc.setQueryData<NotePage>(INBOX_KEYS.list, (page) => {
    if (!page) return page;
    if (page.items.some((x) => x.id === note.id)) { fresh = false; return page; }
    return { ...page, items: [note, ...page.items], unread: page.unread + (note.read ? 0 : 1) };
  });
  if (fresh && !note.read) qc.setQueryData<number>(INBOX_KEYS.unread, (n) => (n ?? 0) + 1);
};

/** Live pushes from the server, for as long as the caller is mounted. */
export const useNotePush = (onNote: (note: QuizNote) => void) => {
  const qc = useQueryClient();
  useEffect(() => onQuizNotificationScoped((note) => {
    if (!note || typeof note.id !== "string" || typeof note.title !== "string") return;
    addPushed(qc, note);
    onNote(note);
  }), [qc, onNote]);
};

/** Marks some (or, with no ids, every) quiz notification read: on screen at once, then on the server. */
export const useMarkRead = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids?: string[]) => markNotesRead(ids),
    onMutate: (ids?: string[]) => {
      const before = { list: qc.getQueryData<NotePage>(INBOX_KEYS.list), unread: qc.getQueryData<number>(INBOX_KEYS.unread) };
      const hit = (x: QuizNote) => !ids || ids.includes(x.id);
      let marked = 0;
      qc.setQueryData<NotePage>(INBOX_KEYS.list, (page) => {
        if (!page) return page;
        marked = page.items.filter((x) => !x.read && hit(x)).length;
        return { ...page, items: page.items.map((x) => (hit(x) ? { ...x, read: true } : x)), unread: ids ? Math.max(0, page.unread - marked) : 0 };
      });
      qc.setQueryData<number>(INBOX_KEYS.unread, (n) => (ids ? Math.max(0, (n ?? 0) - (marked || ids.length)) : 0));
      return before;
    },
    onError: (_e, _ids, before) => {
      if (!before) return;
      qc.setQueryData(INBOX_KEYS.list, before.list);
      qc.setQueryData(INBOX_KEYS.unread, before.unread);
    },
  });
};

export const useNotePrefs = (open: boolean) =>
  useQuery({ queryKey: INBOX_KEYS.prefs, queryFn: getNotePrefs, enabled: open, staleTime: 60_000, retry: 1 });

/** Saves one switch at a time; the switch moves at once and goes back if saving fails. */
export const useSavePrefs = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (change: Partial<NotePrefs>) => saveNotePrefs(change),
    onMutate: (change) => {
      const before = qc.getQueryData<NotePrefs>(INBOX_KEYS.prefs);
      if (before) {
        const next = { ...before };
        for (const [group, value] of Object.entries(change) as [keyof NotePrefs, NotePrefs[keyof NotePrefs]][]) next[group] = { ...before[group], ...value };
        qc.setQueryData(INBOX_KEYS.prefs, next);
      }
      return before;
    },
    onError: (_e, _c, before) => { if (before) qc.setQueryData(INBOX_KEYS.prefs, before); },
    onSuccess: (saved) => qc.setQueryData(INBOX_KEYS.prefs, saved),
  });
};
