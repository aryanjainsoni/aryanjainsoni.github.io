// LIVE LEETCODE (supabase/leetcode.sql). The page is built with last night's numbers; this asks Supabase for the
// latest (refreshed at most every 2 min) and updates everything marked data-lc: solved counts, easy/medium/hard,
// active days, streak, and this year's squares in the LeetCode heatmap (cells carry data-k="YYYY-MM-DD").
import { rpc, helpReady } from '../lib/help';

type Live = { data: null | { submitStatsGlobal: { acSubmissionNum: { difficulty: string; count: number }[] }; userCalendar: { submissionCalendar: string; streak?: number; totalActiveDays?: number } }; fetched_at: string | null; pending: boolean };
const level = (n: number) => (n >= 6 ? 4 : n >= 4 ? 3 : n >= 2 ? 2 : n > 0 ? 1 : 0);
const ago = (iso: string) => { const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`; };

async function run(tries = 0): Promise<void> {
  if (!helpReady() || !document.querySelector('[data-lc]')) return;
  let r: Live;
  try { r = await rpc<Live>('leetcode_live', {}); } catch { return; }
  if (!r?.data) { if (r?.pending && tries < 3) setTimeout(() => run(tries + 1), 3500); return; }
  const n = (d: string) => r.data!.submitStatsGlobal.acSubmissionNum.find((x) => x.difficulty === d)?.count;
  const vals: Record<string, number | undefined> = { all: n('All'), easy: n('Easy'), medium: n('Medium'), hard: n('Hard') };
  const cal = JSON.parse(r.data.userCalendar?.submissionCalendar || '{}') as Record<string, number>;
  // calendar: this year's days (UTC midnight timestamps → YYYY-MM-DD)
  const byDay = new Map<string, number>();
  for (const [ts, c] of Object.entries(cal)) byDay.set(new Date(Number(ts) * 1000).toISOString().slice(0, 10), c);
  document.querySelectorAll<HTMLElement>('.leet .cell[data-k]').forEach((cell) => {
    const c = byDay.get(cell.dataset.k!); if (c == null) return;
    const l = level(c); cell.className = cell.className.replace(/\bl\d\b/, `l${l}`); cell.dataset.l = String(l);
    cell.dataset.t = `${c} submission${c > 1 ? 's' : ''}`;
  });
  // streak: count back from today (or yesterday) using the heatmap's full year + the live days
  const all = new Set<string>([...document.querySelectorAll<HTMLElement>('.leet .cell[data-k]')].filter((x) => x.dataset.l !== '0').map((x) => x.dataset.k!));
  byDay.forEach((_, k) => all.add(k));
  let streak = 0; const d = new Date(); const key = (x: Date) => x.toISOString().slice(0, 10);
  if (!all.has(key(d))) d.setUTCDate(d.getUTCDate() - 1);
  while (all.has(key(d))) { streak++; d.setUTCDate(d.getUTCDate() - 1); }
  vals.streak = streak; vals.best = streak; vals.days = all.size; // best only ever goes up (see the >= below)
  document.querySelectorAll<HTMLElement>('[data-lc]').forEach((el) => {
    const k = el.dataset.lc!;
    if (k === 'when') { el.textContent = r.fetched_at ? `live · updated ${ago(r.fetched_at)}` : 'live'; return; }
    const v = vals[k]; if (v != null && v >= Number(el.textContent?.replace(/\D/g, '') || 0)) el.textContent = el.dataset.lcFmt ? el.dataset.lcFmt.replace('#', String(v)) : String(v);
  });
}
run();
