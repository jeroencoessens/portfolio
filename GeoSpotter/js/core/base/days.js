// Days and weeks of the player's own calendar. Pure; port 1:1.

const pad = (n) => String(n).padStart(2, '0');

/** Local calendar day, e.g. "2026-12-04". */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** The local Monday that starts this week, as a day key. */
export function weekKey(d = new Date()) {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7));
  return dayKey(m);
}
