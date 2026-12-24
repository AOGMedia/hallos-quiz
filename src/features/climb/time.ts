export const DAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];
export const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** "in 3 days", "in 5 hours", for when the week or the day ends. */
export const endsIn = (iso: string, now = Date.now()) => {
  const ms = Date.parse(iso) - now;
  if (!Number.isFinite(ms) || ms <= 0) return "soon";
  const h = Math.ceil(ms / 3_600_000);
  if (h < 24) return `in ${h} ${h === 1 ? "hour" : "hours"}`;
  const d = Math.max(1, Math.round(ms / 86_400_000));
  return `in ${d} ${d === 1 ? "day" : "days"}`;
};
