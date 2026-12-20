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
export const bodyName = (k: ScanKey) => { const l = BODY.find((f) => f[0] === k)![1]; return /^(BM|BMR)/.test(l) ? l : l.toLowerCase(); };
