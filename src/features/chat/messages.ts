import type { ChatMessage } from "@/lib/api/chat";

/** A message on screen. `state` is only set on ones sent from here that the server hasn't confirmed. */
export interface ThreadMessage extends ChatMessage {
  state?: "sending" | "failed";
}

export const isLocal = (id: string) => id.startsWith("local-");

/** Everything known about a chat, once each, oldest first. Later lists win. */
export function mergeMessages(...lists: ThreadMessage[][]): ThreadMessage[] {
  const byId = new Map<string, ThreadMessage>();
  for (const list of lists) for (const m of list) byId.set(m.id, m);
  return [...byId.values()].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );
}

/**
 * The server confirmed the oldest message still being sent (it handles them in
 * order): give it its real id, so the same message coming back with the chat's
 * history replaces it instead of showing twice.
 */
export function confirmOldest(list: ThreadMessage[], id: string, createdAt: string): ThreadMessage[] {
  const at = list.findIndex((m) => m.state === "sending");
  if (at < 0) return list;
  return list.map((m, i) => (i === at ? { ...m, id, createdAt, state: undefined } : m));
}

export function failOldest(list: ThreadMessage[]): ThreadMessage[] {
  const at = list.findIndex((m) => m.state === "sending");
  return at < 0 ? list : list.map((m, i) => (i === at ? { ...m, state: "failed" as const } : m));
}

const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function dayLabel(iso: string, now = new Date()): string {
  const d = new Date(iso);
  const days = Math.round((midnight(now) - midnight(d)) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  return d.toLocaleDateString("en-GB", {
    day: "numeric", month: "short", ...(d.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
}

export const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" }).toLowerCase();

/** In the list: the time today, the day otherwise. */
export function listTime(iso: string | null, now = new Date()): string {
  if (!iso) return "";
  const day = dayLabel(iso, now);
  return day === "Today" ? clock(iso) : day;
}
