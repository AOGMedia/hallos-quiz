const DAY_MS = 86_400_000;
const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** "today", "yesterday" or "12 Dec". */
export function sentOn(iso: string, now = new Date()): string {
  const day = new Date(iso);
  const ago = Math.round((midnight(now) - midnight(day)) / DAY_MS);
  if (ago <= 0) return "today";
  if (ago === 1) return "yesterday";
  const sameYear = day.getFullYear() === now.getFullYear();
  return day.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: sameYear ? undefined : "numeric" });
}
