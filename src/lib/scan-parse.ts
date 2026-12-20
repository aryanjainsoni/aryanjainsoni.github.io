// SMART-SCALE / INBODY SCAN → the numbers of Gym → Body → "Add a scan". Plain text in, values out (no browser code, testable with node).
// Understands "label value" rows, tables, and app tiles where the number sits under or above its label.
export type ScanKey = 'weight' | 'bmi' | 'fatPct' | 'fatMass' | 'smm' | 'lean' | 'visceral' | 'water' | 'bmr' | 'bodyAge' | 'bone' | 'muscle' | 'protein' | 'mineral' | 'subfat' | 'waist' | 'whr' | 'obesity' | 'score';
export type ScanFound = Partial<Record<ScanKey, number>> & { date?: string; height?: number; age?: number; sex?: 'm' | 'f' }; // height (cm) also helps to check the rest
export type Unit = '' | 'kg' | '%' | 'kcal' | 'y' | 'l' | 'cm';
type Tok = { v: number; u: Unit };
type Label = { k: ScanKey | 'x'; a: number; b: number; u: Unit };

// order matters: longer names first; 'x' = other measurements, known only so their numbers are not taken for ours
const NAMES: [ScanKey | 'x', string][] = [
  ['obesity', '(?:degree of obesity|obesity degree)'], ['whr', 'waist[- ]?(?:to[- ])?hip ratio|whr'], ['waist', 'waist circumference|waist size'], ['score', '(?:inbody|fitness|health|body) score'],
  ['subfat', 'subcutaneous fat(?: rate| percentage| ratio)?'],
  ['x', 'muscle[- ]fat analysis|lean body mass index|fat(?:[- ]free)? mass index|ffmi|fmi|smi|visceral fat (?:area|mass)|vfa|segmental \\w+|(?:skeletal )?muscle (?:mass )?index|(?:ideal|target|standard|normal|recommended|optimal|goal) (?:body )?weight|weight (?:control|range|goal|to lose|loss|gain|change)|fat control|muscle control|obesity \\w+|body (?:type|shape)|heart rate|(?:chronological |actual )?\\bage|height|intracellular water|extracellular water|ecw(?:/tbw)?|icw'],
  ['bodyAge', '(?:body|metabolic|physical|physiological) age'],
  ['bmr', 'basal metabol\\w+(?: rate)?|basal metabolism|[be]mr'],
  ['visceral', 'visceral (?:fat|adipose)(?: (?:level|lv|index|rating|grade|area))?'],
  ['lean', 'fat[- ]?free (?:body )?(?:mass|weight)|lean (?:body )?(?:mass|weight)|ffm|lbm'],
  ['fatMass', '(?:body )?fat mass|fat weight|weight of (?:body )?fat|bfm'],
  ['fatPct', 'percent(?:age)? (?:of )?(?:body )?fat|body fat (?:percent(?:age)?|rate|ratio)|fat (?:percent(?:age)?|rate|ratio)|body fat|pbf|bfr|fat(?= ?%)'],
  ['smm', 'skeletal muscles?(?: (?:mass|rate|percentage|ratio))?|smm'],
  ['muscle', 'soft lean mass|slm|muscle (?:mass|rate|percentage|ratio|weight)|muscles?'], ['protein', 'proteins?(?: mass| rate| percentage)?'],
  ['water', '(?:total )?body (?:water|hydration|moisture)(?: (?:rate|percentage|ratio|mass))?|water (?:rate|percentage|content|weight)|moisture|hydration|tbw|water'],
  ['bone', 'bone (?:mass|mineral(?: content)?|weight|salt)|bmc|bone'], ['mineral', 'minerals?'],
  ['bmi', 'body mass index|b\\.?m\\.?i\\.?|bm[il1!]?|em[il1!]'], // the reader often sees "BMI" as "Bm" or "BMl"
  ['weight', '(?:body )?weight|wt\\.?'],
];
export const LABEL = new RegExp(`(?<![a-z])(?:${NAMES.map(([, r]) => `(${r})`).join('|')})(?![a-z])`, 'g');
// what fits: accepted units and a believable range
export const FIT: Record<ScanKey, { u: Unit[]; r: [number, number] }> = {
  weight: { u: ['kg'], r: [25, 250] }, bmi: { u: [], r: [10, 60] }, fatPct: { u: ['%'], r: [3, 65] }, fatMass: { u: ['kg'], r: [1, 150] }, smm: { u: ['kg'], r: [8, 80] }, lean: { u: ['kg'], r: [20, 150] },
  visceral: { u: [], r: [1, 59] }, water: { u: ['%'], r: [25, 80] }, bmr: { u: ['kcal'], r: [700, 4500] }, bodyAge: { u: ['y'], r: [10, 99] }, bone: { u: ['kg'], r: [0.8, 8] },
  muscle: { u: ['kg'], r: [15, 130] }, protein: { u: ['kg'], r: [3, 35] }, mineral: { u: ['kg'], r: [1, 12] }, subfat: { u: ['%'], r: [2, 60] }, waist: { u: ['cm'], r: [40, 200] }, whr: { u: [], r: [0.5, 1.6] }, obesity: { u: ['%'], r: [50, 300] }, score: { u: [], r: [20, 110] },
};
export const UNIT = (s = ''): Unit => (/^(kg|lb|pound)/.test(s) ? 'kg' : /^(%|percent)/.test(s) ? '%' : /kcal|cal/.test(s) ? 'kcal' : /^y/.test(s) ? 'y' : /^l/.test(s) ? 'l' : /^c/.test(s) ? 'cm' : '');

function toks(s: string): Tok[] {
  const t = s.replace(/\([^)]*\d\s*[-~–—][^)]*\)/g, ' ').replace(/\d+(?:\.\d+)?\s*(?:kg|%)?\s*[-~–—]\s*\d+(?:\.\d+)?\s*(?:kg|%)?/g, ' ').replace(/kg\s*\/\s*m\s*[²2^]*2?/g, ' ').replace(/[+±↑↓▲▼]\s*\d+(?:\.\d+)?\s*(?:kg|%)?/g, ' ');
  return [...t.matchAll(/(?<![\d.])(\d+(?:\.\d+)?)\s*(kgs?\b|lbs?\b|pounds?\b|%|kcal\b|cal\b|years?\b|yrs?\b|y\b|lit\w*|l\b|cm\b)?/g)].map((m) => ({ v: /^(lb|pound)/.test(m[2] ?? '') ? +m[1] * 0.45359 : +m[1], u: UNIT(m[2]) }));
}
export const keyAt = (m: RegExpMatchArray) => NAMES[m.slice(1).findIndex((g) => g != null)][0];
const ok = (k: ScanKey, t?: Tok) => !!t && (!t.u || FIT[k].u.includes(t.u)) && t.v >= FIT[k].r[0] && t.v <= FIT[k].r[1];

const MON = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
const DATES = [/\b(20\d\d)[-/.](\d{1,2})[-/.](\d{1,2})\b/g, /\b(\d{1,2})[-/.](\d{1,2})[-/.](20\d\d)\b/g, /\b(\d{1,2})(?:st|nd|rd|th)?[\s,-]+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s,.-]+(20\d\d)\b/g, /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d\d)\b/g];
export function dateOf(s: string): string | undefined {
  for (const [i, re] of DATES.entries()) { const m = new RegExp(re.source).exec(s); if (!m) continue;
    let [y, mo, d] = i === 0 ? [+m[1], +m[2], +m[3]] : i === 1 ? [+m[3], +m[2], +m[1]] : i === 2 ? [+m[3], MON.indexOf(m[2]) + 1, +m[1]] : [+m[3], MON.indexOf(m[1]) + 1, +m[2]];
    if (mo > 12 && d <= 12) [mo, d] = [d, mo]; // 08/25/2026
    const iso = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`, x = new Date(iso + 'T00:00:00Z'); if (!isNaN(+x) && x.toISOString().slice(0, 10) === iso) return iso; }
}

function read(lines: string[], side: 1 | -1) { // side: where a tile's number is when its own line has none (1 = under the label, -1 = above)
  const f: ScanFound = {}, pct: Partial<Record<'smm' | 'muscle' | 'protein', number>> = {}, litres: { water?: number } = {}; let good = 0;
  lines.forEach((line, n) => {
    const all: Label[] = [...line.matchAll(LABEL)].map((m) => { const b = m.index! + m[0].length, u = /^\s*[([]?\s*(kgs?|lbs?|%|kcal|years?|yrs?|l)\s*[)\]]?(?=\s|:|$)/.exec(line.slice(b)); return { k: keyAt(m), a: m.index!, b: b + (u ? u[0].length : 0), u: u ? UNIT(u[1]) : '' }; });
    all.forEach((l, i) => {
      if (l.k === 'x') return;
      let k: ScanKey = l.k; if (k === 'fatPct' && l.u === 'kg') k = 'fatMass'; else if (k === 'fatMass' && l.u === '%') k = 'fatPct';
      const empty = (x: number) => !/\d/.test(line.slice(all[x].b, all[x + 1]?.a)); let first = i, last = i;
      while (first > 0 && empty(first - 1)) first--; while (last < all.length - 1 && empty(last)) last++;
      const size = last - first + 1, at = i - first, own = line.slice(all[last].b, all[last + 1]?.a), own1 = /\d/.test(own);
      const t = toks(own1 ? own : lines[n + side] && ![...lines[n + side].matchAll(LABEL)].length ? lines[n + side] : ''); const cand = size > 1 ? (t.length === size ? [t[at]] : t.filter((x) => x.u && FIT[k].u.includes(x.u))) : [...t].sort((x, y) => Number(FIT[k].u.includes(y.u)) - Number(FIT[k].u.includes(x.u)));
      for (const c of cand) { // a percentage under "Body fat" is fat %, kilos are fat mass; same idea for muscle and water
        if (k === 'fatPct' && c.u === 'kg') { if (ok('fatMass', c)) f.fatMass ??= c.v; continue; }
        if ((k === 'smm' || k === 'muscle' || k === 'protein') && (c.u === '%' || l.u === '%')) { if (c.v > 5 && c.v < 95) pct[k] ??= c.v; continue; }
        if (k === 'water' && (c.u === 'l' || c.u === 'kg' || l.u === 'l' || l.u === 'kg')) { if (c.v > 10 && c.v < 100) litres.water ??= c.v; continue; }
        if (ok(k, c)) { if (f[k] == null) { f[k] = c.v; good += c.u ? 1.5 : 1; } break; }
      }
    });
  });
  const r = (x: number, d = 10) => Math.round(x * d) / d, w = f.weight;
  if (w) { for (const k of ['smm', 'muscle', 'protein'] as const) if (f[k] == null && pct[k]) f[k] = r((w * pct[k]!) / 100); if (f.water == null && litres.water) f.water = r((litres.water / w) * 100); if (f.fatPct == null && f.fatMass) f.fatPct = r((f.fatMass / w) * 100); }
  if (w && f.fatPct && f.fatMass && Math.abs((w * f.fatPct) / 100 - f.fatMass) < 0.6) good += 2; if (w && f.lean && f.fatMass && Math.abs(w - f.fatMass - f.lean) < 0.6) good += 2;
  return { f, good };
}

export function parseScan(raw: string): ScanFound {
  let text = raw.toLowerCase().replace(/(\d),(\d{3})(?!\d)/g, '$1$2').replace(/(\d),(\d)/g, '$1.$2').replace(/\bkq\b/g, 'kg').replace(/(\d\s?)[i1|]b\b/g, '$1lb').replace(/(\d)\s*kq\b/g, '$1kg').replace(/(\d):(\d)(?!\d)/g, '$1.$2').replace(/(\d)\.\s+(\d)(?!\d)/g, '$1.$2').replace(/\b([1-4])\s(\d{3})(?=\s*k)/g, '$1$2').replace(/\b([1-7]\d)(\d)\s*%/g, '$1.$2%').replace(/[|\t:=•·]/g, ' '); // "20:5", "20. 5", "1 600 kcal", "555 %" are slips of the reader
  const date = dateOf(text); for (const re of DATES) text = text.replace(re, ' '); text = text.replace(/\b\d{1,2}\s\d{2}(?:\s\d{2})?\s*(?:am|pm)\b/g, ' ');
  const lines = text.split(/\n+/).map((l) => l.replace(/\s+/g, ' ').trim()).map((l) => ((l.match(/\d+(?:\.\d+)?/g) ?? []).length === 2 ? l.replace(/\b(\d{2}) (\d)(?= ?(?:kg|%))/, '$1.$2') : l)).filter((l) => /[a-z0-9]/.test(l)), a = read(lines, 1), b = read(lines, -1), f = (b.good > a.good ? b : a).f;
  for (const k of Object.keys(f) as ScanKey[]) f[k] = Math.round(f[k]! * 100) / 100;
  const h = /height\s*(?:\(?cm\)?)?\s*(\d{3}(?:\.\d+)?)/.exec(text); if (h && +h[1] >= 120 && +h[1] <= 230) f.height = +h[1];
  if (date) f.date = date; return f;
}

// Several readings of one picture → one answer. Each reading votes; numbers that agree with each other (BMI with height and weight, fat % with
// fat mass …) win over ones that do not. sure = every number found was read the same way at least twice and nothing contradicts.
export const WHOLE: ScanKey[] = ['visceral', 'bmr', 'bodyAge', 'score', 'obesity'], near = (a: number, b: number, d: number) => Math.abs(a - b) <= d;
export function mergeScans(list: ScanFound[]): { best: ScanFound; sure: boolean } {
  const keys = Object.keys(FIT) as ScanKey[], rank = (k: ScanKey | 'height' | 'age') => { const m = new Map<number, number>(); for (const f of list) { const v = f[k]; if (v != null) m.set(v, (m.get(v) ?? 0) + 1); }
    if (k !== 'age' && !WHOLE.includes(k as ScanKey)) for (const [v, n] of [...m]) if (Number.isInteger(v)) { const full = [...m.keys()].filter((x) => !Number.isInteger(x) && Math.floor(x) === v).sort((a, b) => m.get(b)! - m.get(a)!)[0]; if (full != null) { m.set(full, m.get(full)! + n * 0.5); m.delete(v); } } // "20" is a "20.5" that lost its end
    return [...m].sort((a, b) => b[1] - a[1]).slice(0, 4); };
  const R = Object.fromEntries(keys.map((k) => [k, rank(k)])) as Record<ScanKey, [number, number][]>, height = rank('height')[0]?.[0], lean = R.lean[0]?.[0], none: [undefined, number][] = [[undefined, 0]], of = (k: ScanKey) => [...R[k], ...none];
  let top = -1, pick: (number | undefined)[] = [], clash = false;
  for (const [w, a] of of('weight')) for (const [b, c] of of('bmi')) for (const [p, d] of of('fatPct')) for (const [m, e] of of('fatMass')) {
    let s = a + c + d + e, bad = false; const test = (good: boolean, n: number) => { s += good ? n : -n; if (!good) bad = true; };
    if (w && b && height) test(near(w / (height / 100) ** 2, b, 0.25), 2); if (w && p && m) test(near((w * p) / 100, m, 0.12), 2); if (w && lean) test(w > lean, 2); if (w && m && lean && near(w - m, lean, 0.2)) s += 2; // InBody: weight = fat + fat-free
    if (s > top) { top = s; pick = [w, b, p, m]; clash = bad; } }
  const part: Partial<Record<ScanKey, [number, number]>> = { smm: [0.2, 0.62], lean: [0.4, 0.97], bone: [0.02, 0.08], muscle: [0.35, 0.95], protein: [0.08, 0.25], mineral: [0.02, 0.09] }, body = pick[0]; // what these can be as a share of the body's weight
  const best: ScanFound = {}; for (const k of keys) { const r = part[k], v = R[k].find(([x]) => !r || !body || (x >= r[0] * body && x <= r[1] * body))?.[0]; if (v != null) best[k] = v; }
  (['weight', 'bmi', 'fatPct', 'fatMass'] as ScanKey[]).forEach((k, i) => { if (pick[i] == null) delete best[k]; else best[k] = pick[i]; });
  if (best.weight && best.bmi != null && height && !near(best.weight / (height / 100) ** 2, best.bmi, 0.6)) delete best.bmi; // taken from the scale of a bar
  if (best.weight && best.bmi == null && height) best.bmi = Math.round((best.weight / (height / 100) ** 2) * 10) / 10;
  if (best.weight && best.lean && best.fatPct != null) { // fat and lean must add up to the body (some reports call a slightly smaller number lean)
    const p = 100 - (best.lean / best.weight) * 100; if (Math.abs(p - best.fatPct) > 8) { const v = R.fatPct.find(([x]) => Math.abs(x - p) < 3)?.[0]; if (v != null) best.fatPct = v; else delete best.fatPct; } }
  const { weight: W, fatMass: M } = best; if (W && M) { const p = (M / W) * 100; if (best.fatPct == null || (best.lean && near(W - M, best.lean, 0.2) && !near(p, best.fatPct, 0.3))) best.fatPct = Math.round(p * 10) / 10; if (best.lean && near(W - M, best.lean, 0.09)) best.lean = Math.round((W - M) * 100) / 100; }
  const pr = R.protein[0]?.[0]; if (best.protein == null && pr && W && pr >= 10 && pr <= 25) best.protein = Math.round((W * pr) / 10) / 10; // a percentage whose % sign was not read
  const free = W && M ? W - M : best.lean; // fat-free mass
  if (free && best.smm && (best.smm < free * 0.48 || best.smm > free * 0.68)) { const v = R.smm.find(([x]) => x >= free * 0.48 && x <= free * 0.66)?.[0]; if (v) best.smm = v; else delete best.smm; } // skeletal muscle is about 56 % of it
  if (best.muscle && free && best.muscle < free * 0.72) { best.smm ??= best.muscle; delete best.muscle; } // all muscle is about 95 % of the fat-free mass, skeletal muscle about 56 %
  if (best.water && free && W && near(best.water, free * 0.732, 1.2) && !near(best.water, (free * 73.2) / W, 4)) best.water = Math.round((best.water / W) * 1000) / 10; // litres without their unit
  if (best.water && W && best.fatPct != null) { const ok = (x: number) => x / (100 - best.fatPct!) > 0.64 && x / (100 - best.fatPct!) < 0.8; if (!ok(best.water)) { const v = R.water.find(([x]) => ok(x))?.[0]; if (v) best.water = v; else delete best.water; } } // water is about 73 % of everything that is not fat
  if (best.mineral && best.protein && best.water && W && M) { const rest = W - M - (W * best.water) / 100 - best.protein, ok = (x: number) => Math.abs(x - rest) < 0.2; if (!ok(best.mineral)) { const v = R.mineral.find(([x]) => ok(x))?.[0]; if (v) best.mineral = v; else delete best.mineral; } } // water + protein + minerals = everything that is not fat
  if (best.mineral && Number.isInteger(best.mineral)) delete best.mineral; // its decimals were not read
  if (best.muscle && best.muscle === best.lean) delete best.muscle;
  const age = rank('age')[0]?.[0], sex = list.find((f) => f.sex)?.sex; if (age) best.age = age; if (sex) best.sex = sex;
  if (height) best.height = height; const date = list.find((f) => f.date)?.date; if (date) best.date = date;
  return { best, sure: !clash && keys.every((k) => best[k] != null && (R[k].find(([v]) => v === best[k])?.[1] ?? 0) >= 2) };
}
export const scanScore = (f: ScanFound) => Object.keys(f).filter((k) => !['date', 'height', 'age', 'sex'].includes(k)).length;
