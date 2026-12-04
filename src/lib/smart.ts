// SMART GYM — pure logic for Sādhana (no storage, no DOM). Used by src/scripts/fit-app.ts.
// 1. Progressive overload (double progression) on the weekly plan in src/data/workout.ts
// 2. Recovery score → train heavy / normal / light
// 3. Gym-day carbs (carb cycling with the same weekly calories)
// 4. Phase engine: habit → main → diet break → finish (and deload weeks)
// 5. Sunday coach: one verdict + one small change per week
import type { Goal } from './fit';
import { addDays, diffDays } from './fit';

// ---------- 1. progressive overload ----------
export type SetLog = { kg?: number; r?: number };
export type Reps = { kind: 'reps' | 'max' | 'time'; lo: number; hi: number };
/** '8–12' → 8..12 · '10' → 10..10 · '10 / side' → 10 · 'max' → bodyweight max · '45 s' → time */
export function parseReps(s: string): Reps {
  if (/max/i.test(s)) return { kind: 'max', lo: 0, hi: 0 };
  const n = (s.match(/\d+/g) ?? []).map(Number);
  if (/\bs\b|sec/i.test(s)) return { kind: 'time', lo: n[0] ?? 30, hi: n[1] ?? n[0] ?? 30 };
  return { kind: 'reps', lo: n[0] ?? 8, hi: n[1] ?? n[0] ?? 12 };
}
/** smallest sensible jump for this lift */
export const incOf = (name: string) => (/lateral|fly|flye|curl|raise|face pull|neck|wrist/i.test(name) ? 1 : /dumbbell|one-arm|arnold/i.test(name) ? 2 : 2.5);
export const e1rm = (kg: number, r: number) => kg * (1 + r / 30); // Epley
export type Hint = { kg?: number; r: number; up: 'kg' | 'rep' | 'same' | 'first'; text: string };
/** what to aim for today, from the last session of the same exercise */
export function suggest(name: string, reps: Reps, last: SetLog[] | undefined): Hint {
  const done = (last ?? []).filter((s) => s.r);
  if (!done.length) return { r: reps.kind === 'reps' ? reps.lo : 0, up: 'first', text: reps.kind === 'reps' ? `First time: pick a weight you can lift ${reps.hi} times with 1–2 reps to spare.` : reps.kind === 'time' ? `Hold for ${reps.lo} s.` : 'As many clean reps as you can.' };
  const topKg = Math.max(...done.map((s) => s.kg ?? 0)), best = Math.max(...done.map((s) => s.r ?? 0));
  if (reps.kind === 'time') return { kg: topKg || undefined, r: best + 5, up: 'rep', text: `Last: ${best} s → try ${best + 5} s.` };
  if (reps.kind === 'max') return { kg: topKg || undefined, r: best + 1, up: 'rep', text: `Last best: ${best} reps → beat it: ${best + 1}.` };
  const atKg = done.filter((s) => (s.kg ?? 0) === topKg), allTop = atKg.length >= Math.min(done.length, 2) && atKg.every((s) => (s.r ?? 0) >= reps.hi);
  if (allTop && topKg) { const kg = topKg + incOf(name); return { kg, r: reps.lo, up: 'kg', text: `All sets hit ${reps.hi} → go up to ${kg} kg × ${reps.lo}.` }; }
  const low = Math.min(...atKg.map((s) => s.r ?? 0)), r = Math.min(reps.hi, low + 1);
  return { kg: topKg || undefined, r, up: r > low ? 'rep' : 'same', text: `Last: ${topKg ? topKg + ' kg' : 'bodyweight'} × ${atKg.map((s) => s.r).join(', ')} → aim ${r}+ reps on every set.` };
}
/** muscle text from the plan ('Side delts (WIDTH)', 'Lats · biceps') → one main group for weekly volume */
export const GROUPS = ['Back', 'Side delts', 'Rear delts', 'Shoulders', 'Chest', 'Triceps', 'Biceps', 'Forearms', 'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Abs', 'Neck'] as const;
export type Group = (typeof GROUPS)[number];
const RULES: [RegExp, Group][] = [
  [/neck/, 'Neck'], [/\babs\b|core|oblique/, 'Abs'], [/side delt|lateral/, 'Side delts'], [/rear delt|reverse fly|face pull/, 'Rear delts'],
  [/hamstring|leg curl|romanian/, 'Hamstrings'], [/\blats?\b|back|row|pull/, 'Back'], [/delt|shoulder|arnold/, 'Shoulders'],
  [/chest|pec|bench|crossover|push|dip/, 'Chest'], [/tricep|skull/, 'Triceps'], [/bicep|brachial|curl/, 'Biceps'], [/forearm|wrist/, 'Forearms'], [/calf|calves/, 'Calves'],
  [/quad|leg|squat|lunge|press/, 'Quads'], [/glute|thrust/, 'Glutes'],
];
const match = (t: string) => RULES.find(([re]) => re.test(t))?.[1];
/** the plan's muscle text decides first ('Triceps' on a close-grip bench), the exercise name only if that says nothing */
export const groupOf = (muscle: string, name = ''): Group => match(muscle.toLowerCase()) ?? match(name.toLowerCase()) ?? 'Abs';
export const VOLUME = { lo: 10, hi: 20 }; // hard sets / muscle / week that grow muscle (dose–response, Schoenfeld 2017)

// ---------- 2. recovery ----------
export type Recovery = { score: number; mode: 'heavy' | 'normal' | 'light'; why: string[] };
/** sleep (h, last night), sleep7 (7-night average), sore 1 (fresh) … 5 (very sore), sets yesterday */
export function recovery(o: { sleep?: number; sleep7?: number; sore?: number; setsYesterday: number; deloadWeek: boolean }): Recovery {
  const why: string[] = [];
  const sl = o.sleep ?? o.sleep7; const sleepPts = sl == null ? 30 : Math.max(0, Math.min(45, ((sl - 4.5) / 3.5) * 45)); // 4.5 h → 0, 8 h+ → 45
  const sorePts = o.sore == null ? 25 : ((5 - o.sore) / 4) * 35;
  const loadPts = o.setsYesterday > 24 ? 5 : o.setsYesterday > 16 ? 12 : 20;
  const score = Math.round(sleepPts + sorePts + loadPts);
  if (sl != null && sl < 6.5) why.push(`only ${sl} h sleep`);
  if (o.sleep7 != null && o.sleep7 < 7) why.push(`7-night average ${o.sleep7.toFixed(1)} h`);
  if (o.sore != null && o.sore >= 4) why.push('very sore');
  if (o.setsYesterday > 24) why.push(`${o.setsYesterday} hard sets yesterday`);
  if (o.deloadWeek) { why.push('deload week (planned)'); return { score: Math.min(score, 60), mode: 'light', why }; }
  return { score, mode: score >= 75 ? 'heavy' : score >= 50 ? 'normal' : 'light', why };
}

// ---------- 3. gym-day carbs ----------
/** same weekly calories, more on lifting days: rest days give up to 250 kcal (≈60 g carbs), lifting days share it */
export function carbShift(isTrain: boolean, trainDays: number) {
  const rest = 7 - trainDays; if (!rest || !trainDays) return 0;
  const R = 250; return isTrain ? Math.round((R * rest) / trainDays) : -R;
}

// ---------- 4. phase engine ----------
export type Phase = { key: 'habit' | 'main' | 'break' | 'finish'; name: string; from: string; to: string; mult: number; deload: boolean; note: string };
/** habit (2 weeks, gentle) → main → a 7-day diet break after week 8 on cuts/recomps longer than 9 weeks → finish.
 *  main + finish run slightly harder (≤ ×1.2) so the WHOLE goal still lands on time. Bulks: no diet break. */
export function phases(g: Goal): Phase[] {
  const D = g.days, H = Math.min(14, Math.floor(D / 4)), brk = g.type !== 'bulk' && D >= 63 ? { at: 56, len: 7 } : null;
  const hardDays = D - H - (brk ? brk.len : 0), mult = Math.min(1.2, hardDays > 0 ? (D - H * 0.75) / hardDays : 1);
  const r = (a: number, b: number) => ({ from: addDays(g.start, a), to: addDays(g.start, b - 1) });
  const out: Phase[] = [{ key: 'habit', name: 'Habit phase', ...r(0, H), mult: 0.75, deload: false, note: 'Gentler deficit. Build the routine: weigh-ins, protein, steps, every planned session.' }];
  if (brk) {
    out.push({ key: 'main', name: g.type === 'cut' ? 'Fat loss' : 'Recomp push', ...r(H, brk.at), mult, deload: false, note: 'Full plan. Progressive overload on every lift.' });
    out.push({ key: 'break', name: 'Diet break + deload', ...r(brk.at, brk.at + brk.len), mult: 0, deload: true, note: 'Eat at maintenance for 7 days and lift lighter (–10%, 2 sets). Hunger, sleep and strength reset.' });
    out.push({ key: 'finish', name: 'Finish', ...r(brk.at + brk.len, D), mult, deload: false, note: 'Last push to the target. Keep protein high, keep lifting heavy.' });
  } else out.push({ key: 'main', name: g.type === 'bulk' ? 'Lean bulk' : g.type === 'cut' ? 'Fat loss' : 'Recomp push', ...r(H, D), mult, deload: false, note: 'Full plan. Progressive overload on every lift.' });
  return out;
}
export const phaseAt = (g: Goal, d: string) => { const ps = phases(g); return ps.find((p) => d >= p.from && d <= p.to) ?? (d < g.start ? undefined : ps[ps.length - 1]); };
/** deload every 6th lifting week in long main phases (weeks 6, 12 …), besides the diet-break week */
export const deloadWeek = (g: Goal, d: string) => { const p = phaseAt(g, d); if (!p) return false; if (p.deload) return true; const w = Math.floor(diffDays(g.start, d) / 7) + 1; return p.key !== 'habit' && w % 6 === 0; };

// ---------- 5. Sunday coach ----------
export type CoachIn = {
  type: Goal['type']; expectKg: number;           // expected weight change for the week (kg, − = loss)
  avgNow?: number; avgPrev?: number;              // 7-day average weight, this and last week
  logDays: number; stepsPct: number; proteinDays: number; sleepAvg?: number;
  sessions: number; planned: number; prs: number; isBreak: boolean;
};
export type Coach = { tone: 'good' | 'fix' | 'change'; title: string; lines: string[]; kcal: number; steps: number };
export function coach(c: CoachIn): Coach {
  const lines: string[] = [], change = c.avgNow != null && c.avgPrev != null ? c.avgNow - c.avgPrev : undefined;
  const adherent = c.logDays >= 5 && c.stepsPct >= 0.85 && c.sessions >= c.planned - 1;
  if (change != null) lines.push(`Weight (7-day average): ${change >= 0 ? '+' : '−'}${Math.abs(change).toFixed(2)} kg vs last week · plan ${c.expectKg >= 0 ? '+' : '−'}${Math.abs(c.expectKg).toFixed(2)} kg.`);
  else lines.push('Not enough weigh-ins for a trend yet — weigh in at least 4 mornings this week.');
  lines.push(`Workouts ${c.sessions}/${c.planned} · steps ${Math.round(c.stepsPct * 100)}% of target · protein hit on ${c.proteinDays}/7 days · food logged ${c.logDays}/7 days${c.sleepAvg != null ? ` · sleep ${c.sleepAvg.toFixed(1)} h` : ''}.`);
  if (c.prs) lines.push(`🏆 ${c.prs} new personal record${c.prs > 1 ? 's' : ''} this week — the muscle is coming.`);
  if (c.sleepAvg != null && c.sleepAvg < 7) lines.push('😴 Sleep under 7 h slows fat loss and strength. Aim for 7.5 h before changing food.');
  if (c.isBreak) return { tone: 'good', title: 'Diet-break week — maintenance on purpose.', lines, kcal: 0, steps: 0 };
  if (!adherent) return { tone: 'fix', title: 'No plan change — first hit the basics for 7 days.', lines: [...lines, 'The plan only changes when the week was followed; otherwise we would be fixing the wrong thing.'], kcal: 0, steps: 0 };
  if (change == null) return { tone: 'good', title: 'Good week. Keep going.', lines, kcal: 0, steps: 0 };
  const gap = change - c.expectKg; // + = heavier than planned
  const cutting = c.type !== 'bulk';
  if (cutting && gap > 0.25) return { tone: 'change', title: 'Fat loss is slower than planned.', lines: [...lines, 'Small fix: 100 kcal less food a day and 1,000 more steps.'], kcal: -100, steps: 1000 };
  if (cutting && gap < -0.45) return { tone: 'change', title: 'Losing too fast — muscle at risk.', lines: [...lines, 'Eat 100 kcal more a day so strength keeps going up.'], kcal: 100, steps: 0 };
  if (!cutting && gap < -0.2) return { tone: 'change', title: 'Not gaining enough.', lines: [...lines, 'Add 100 kcal a day (mostly carbs around the workout).'], kcal: 100, steps: 0 };
  if (!cutting && gap > 0.3) return { tone: 'change', title: 'Gaining too fast — extra will be fat.', lines: [...lines, 'Cut 100 kcal a day.'], kcal: -100, steps: 0 };
  return { tone: 'good', title: 'Right on plan. Change nothing.', lines, kcal: 0, steps: 0 };
}
