// The numbers a body report can have: shared by Gym → Body (his) and /tools/bmi/ (visitors). Only the ones a report really has are shown.
import type { ScanKey } from './scan-parse';
export const BODY: [ScanKey, string, string, boolean | null][] = [
  // key, label, unit, lowerIsBetter (null = neutral)
  ['weight', 'Weight', 'kg', null], ['bmi', 'BMI', '', null], ['fatPct', 'Body fat', '%', true], ['fatMass', 'Fat mass', 'kg', true],
  ['smm', 'Skeletal muscle', 'kg', false], ['muscle', 'Muscle mass', 'kg', false], ['lean', 'Lean mass', 'kg', false], ['visceral', 'Visceral fat', 'lv', true], ['subfat', 'Subcutaneous fat', '%', true],
  ['water', 'Body water', '%', false], ['protein', 'Protein', 'kg', false], ['mineral', 'Minerals', 'kg', null], ['bone', 'Bone mass', 'kg', false],
  ['bmr', 'BMR', 'kcal', false], ['bodyAge', 'Body age', 'y', true], ['waist', 'Waist', 'cm', true], ['whr', 'Waist-hip ratio', '', true], ['obesity', 'Obesity degree', '%', true], ['score', 'Body score', '/100', false],
];
export const MAIN: ScanKey[] = ['weight', 'bmi', 'fatPct', 'fatMass', 'smm', 'lean', 'visceral', 'water', 'bmr', 'bodyAge', 'bone']; // always in the form; the rest appear when a report has them
// Progress or not, between two readings. '' = no change, or a number that is neither good nor bad (minerals).
// Weight and BMI have no better direction of their own: they are judged by `aim` (closer to it = good) — the goal if one is set, else the healthy BMI range.
export type Trend = 'good' | 'bad' | '';
export const HEALTHY_BMI: [number, number] = [18.5, 22.9]; // WHO cut-offs for South Asians
export function trendOf(k: ScanKey, a: number, b: number, aim?: [number, number]): Trend {
  const dp = k === 'whr' ? 100 : 10; if (Math.round(a * dp) === Math.round(b * dp)) return '';
  const low = BODY.find((f) => f[0] === k)![3]; if (low !== null) return b < a === low ? 'good' : 'bad';
  if (!aim) return '';
  const off = (v: number) => Math.max(aim[0] - v, v - aim[1], 0), d = off(b) - off(a); return Math.abs(d) < 1e-6 ? '' : d < 0 ? 'good' : 'bad';
}
export const trendWord = (t: Trend, same: boolean) => (same ? 'No change' : t === 'good' ? 'Improving' : t === 'bad' ? 'Getting worse' : 'Changed');
export const bodyName = (k: ScanKey) => { const l = BODY.find((f) => f[0] === k)![1]; return /^(BM|BMR)/.test(l) ? l : l.toLowerCase(); };
