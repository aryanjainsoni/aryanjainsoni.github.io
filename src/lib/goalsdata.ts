// Read-only view of the Today goals (same storage + rules as GoalsBoard.astro), for the Yantra tools.
// Browser only — the lists and ticks live in localStorage and are never published.
import { goals as DEFAULTS } from '../data/profile';

export type Goal = { id: string; name: string; cat?: string; time?: string; days?: string[] };
type List = { from: string; daily: Goal[]; weekly: unknown[] };

const read = <T,>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };

function lists(): List[] {
  const l = read<List[]>('goals:lists');
  if (Array.isArray(l) && l.length) return [...l].sort((a, b) => a.from.localeCompare(b.from));
  const c = read<{ daily: Goal[]; weekly: unknown[] }>('goals:config');
  return [{ from: '0000-00-00', daily: c?.daily ?? (DEFAULTS.daily as Goal[]), weekly: c?.weekly ?? [] }];
}

/** the daily goal list that was in force on day k (YYYY-MM-DD) */
export function dailyFor(k: string): Goal[] {
  const only = read<{ daily: Goal[] }>('goals:only:' + k);
  let L: Goal[];
  if (only && Array.isArray(only.daily)) L = only.daily;
  else { let e = lists()[0]; for (const x of lists()) if (x.from <= k) e = x; L = e.daily; }
  // goals that repeat only on some weekdays (days: ['wed']) count only on those days
  const [y, m, d] = k.split('-').map(Number), wd = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][new Date(y, m - 1, d).getDay()];
  return L.filter((g) => !g.days?.length || g.days.includes(wd));
}
/** ticks for day k: { goalId: true } */
export const ticksFor = (k: string): Record<string, boolean> => read<Record<string, boolean>>('goals:' + k) ?? {};
export const dayPct = (k: string) => { const L = dailyFor(k), t = ticksFor(k); return L.length ? L.filter((g) => t[g.id]).length / L.length : 0; };
export const hasAnyGoalData = () => Object.keys(localStorage).some((k) => /^goals:\d{4}-\d{2}-\d{2}$/.test(k));
