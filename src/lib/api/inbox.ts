import apiClient from "./client";

/**
 * The quiz bell. Items live in the platform's shared notification list
 * (server: modules/inbox); `app=quiz` keeps only the quiz's own, so the
 * website's bell and this one never mix. Settings live in modules/quizNotify.
 */

export type NoteGroup = "challenges" | "money" | "events" | "progress";

export interface QuizNote {
  id: string;
  /** "quiz.match_won", "quiz.challenge_missed", ... */
  kind: string;
  title: string;
  body: string;
  /** A path inside the quiz app, like "/wallet", or null. */
  url: string | null;
  read: boolean;
  createdAt: string;
}

export interface NotePage {
  items: QuizNote[];
  unread: number;
  more: boolean;
}

export type NotePrefs = Record<NoteGroup, { app: boolean; email: boolean }>;

const BASE = "/api/inbox";
const APP = { app: "quiz" } as const;

export const getNotes = async (before?: string): Promise<NotePage> => {
  const res = await apiClient.get<{ data: NotePage }>(BASE, { params: { ...APP, ...(before ? { before } : {}) } });
  return res.data.data;
};

export const getUnreadNotes = async (): Promise<number> => {
  const res = await apiClient.get<{ data: { unread: number } }>(`${BASE}/unread-count`, { params: APP });
  return Number(res.data.data?.unread) || 0;
};

/** No ids marks every quiz item read. */
export const markNotesRead = async (ids?: string[]): Promise<void> => {
  await apiClient.post(`${BASE}/read`, ids ? { ids } : {}, { params: APP });
};

export const getNotePrefs = async (): Promise<NotePrefs> => {
  const res = await apiClient.get<{ data: NotePrefs }>("/api/quiz/notifications/prefs");
  return res.data.data;
};

export const saveNotePrefs = async (prefs: Partial<NotePrefs>): Promise<NotePrefs> => {
  const res = await apiClient.put<{ data: NotePrefs }>("/api/quiz/notifications/prefs", prefs);
  return res.data.data;
};
