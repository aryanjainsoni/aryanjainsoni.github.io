// SMART-SCALE / INBODY SCAN → the numbers of Gym → Body → "Add a scan". Plain text in, values out (no browser code, testable with node).
// Understands "label value" rows, tables, and app tiles where the number sits under or above its label.
export type ScanKey = 'weight' | 'bmi' | 'fatPct' | 'fatMass' | 'smm' | 'lean' | 'visceral' | 'water' | 'bmr' | 'bodyAge' | 'bone';
export type ScanFound = Partial<Record<ScanKey, number>> & { date?: string };
type Unit = '' | 'kg' | '%' | 'kcal' | 'y' | 'l';
type Tok = { v: number; u: Unit };
type Label = { k: ScanKey | 'x'; a: number; b: number; u: Unit };

// order matters: longer names first; 'x' = other measurements, known only so their numbers are not taken for ours
const NAMES: [ScanKey | 'x', string][] = [
  ['x', 'subcutaneous fat(?: mass| rate)?|segmental \\w+|(?:ideal|target|standard|normal|recommended|optimal|goal) (?:body )?weight|weight (?:control|range|goal|to lose|loss|gain|change)|fat control|muscle control|obesity \\w+|protein(?: mass| rate)?|minerals?|waist[- ]hip ratio|whr|body (?:type|score|shape)|health score|inbody score|heart rate|(?:chronological |actual )?\\bage|height|intracellular water|extracellular water|ecw(?:/tbw)?|icw'],
  ['bodyAge', '(?:body|metabolic|physical|physiological) age'],
  ['bmr', 'basal metabol\\w+(?: rate)?|basal metabolism|bmr'],
  ['visceral', 'visceral (?:fat|adipose)(?: (?:level|lv|index|rating|grade|area))?'],
  ['lean', 'fat[- ]?free (?:body )?(?:mass|weight)|lean (?:body )?(?:mass|weight)|ffm|lbm'],
  ['fatMass', '(?:body )?fat mass|fat weight|bfm'],
  ['fatPct', 'percent(?:age)? (?:of )?body fat|body fat (?:percent(?:age)?|rate|ratio)|fat (?:percent(?:age)?|rate|ratio)|body fat|pbf|bfr'],
  ['smm', 'skeletal muscles?(?: (?:mass|rate|percentage|ratio))?|smm'],
  ['x', 'muscle (?:mass|rate|percentage|ratio)|muscles?'],
  ['water', '(?:total )?body (?:water|hydration|moisture)(?: (?:rate|percentage|ratio|mass))?|water (?:rate|percentage|content|weight)|moisture|hydration|tbw|water'],
  ['bone', 'bone (?:mass|mineral(?: content)?|weight|salt)|bmc|bone'],
  ['bmi', 'body mass index|b\\.?m\\.?i\\.?|bm[l1!]?'], // the reader often sees "BMI" as "Bm" or "BMl"
  ['weight', '(?:body )?weight|wt\\.?'],
];
const LABEL = new RegExp(`(?<![a-z])(?:${NAMES.map(([, r]) => `(${r})`).join('|')})(?![a-z])`, 'g');
// what fits: accepted units and a believable range
const FIT: Record<ScanKey, { u: Unit[]; r: [number, number] }> = {
  weight: { u: ['kg'], r: [25, 250] }, bmi: { u: [], r: [10, 60] }, fatPct: { u: ['%'], r: [3, 65] }, fatMass: { u: ['kg'], r: [1, 150] }, smm: { u: ['kg'], r: [8, 80] }, lean: { u: ['kg'], r: [20, 150] },
  visceral: { u: [], r: [1, 59] }, water: { u: ['%'], r: [25, 80] }, bmr: { u: ['kcal'], r: [700, 4500] }, bodyAge: { u: ['y'], r: [10, 99] }, bone: { u: ['kg'], r: [0.8, 8] },
};
const UNIT = (s = ''): Unit => (/^(kg|lb|pound)/.test(s) ? 'kg' : /^(%|percent)/.test(s) ? '%' : /kcal|cal/.test(s) ? 'kcal' : /^y/.test(s) ? 'y' : /^l/.test(s) ? 'l' : '');

function toks(s: string): Tok[] {
  const t = s.replace(/\([^)]*\d\s*[-~–—][^)]*\)/g, ' ').replace(/\d+(?:\.\d+)?\s*(?:kg|%)?\s*[-~–—]\s*\d+(?:\.\d+)?\s*(?:kg|%)?/g, ' ').replace(/kg\s*\/\s*m\s*[²2^]*2?/g, ' ').replace(/[+±↑↓▲▼]\s*\d+(?:\.\d+)?\s*(?:kg|%)?/g, ' ');
  return [...t.matchAll(/(?<![\d.])(\d+(?:\.\d+)?)\s*(kgs?\b|lbs?\b|pounds?\b|%|kcal\b|cal\b|years?\b|yrs?\b|y\b|lit\w*|l\b)?/g)].map((m) => ({ v: /^(lb|pound)/.test(m[2] ?? '') ? +m[1] * 0.45359 : +m[1], u: UNIT(m[2]) }));
}
const ok = (k: ScanKey, t?: Tok) => !!t && (!t.u || FIT[k].u.includes(t.u)) && t.v >= FIT[k].r[0] && t.v <= FIT[k].r[1];

const MON = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
const DATES = [/\b(20\d\d)[-/.](\d{1,2})[-/.](\d{1,2})\b/g, /\b(\d{1,2})[-/.](\d{1,2})[-/.](20\d\d)\b/g, /\b(\d{1,2})(?:st|nd|rd|th)?[\s,-]+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s,.-]+(20\d\d)\b/g, /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d\d)\b/g];
function dateOf(s: string): string | undefined {
  for (const [i, re] of DATES.entries()) { const m = new RegExp(re.source).exec(s); if (!m) continue;
    let [y, mo, d] = i === 0 ? [+m[1], +m[2], +m[3]] : i === 1 ? [+m[3], +m[2], +m[1]] : i === 2 ? [+m[3], MON.indexOf(m[2]) + 1, +m[1]] : [+m[3], MON.indexOf(m[1]) + 1, +m[2]];
    if (mo > 12 && d <= 12) [mo, d] = [d, mo]; // 08/25/2026
    const iso = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`, x = new Date(iso + 'T00:00:00Z'); if (!isNaN(+x) && x.toISOString().slice(0, 10) === iso) return iso; }
}

function read(lines: string[], side: 1 | -1) { // side: where a tile's number is when its own line has none (1 = under the label, -1 = above)
  const f: ScanFound = {}, pct: { smm?: number } = {}, litres: { water?: number } = {}; let good = 0;
  lines.forEach((line, n) => {
    const all: Label[] = [...line.matchAll(LABEL)].map((m) => { const b = m.index! + m[0].length, u = /^\s*[([]?\s*(kgs?|lbs?|%|kcal|years?|yrs?|l)\s*[)\]]?(?=\s|:|$)/.exec(line.slice(b)); return { k: NAMES[m.slice(1).findIndex((g) => g != null)][0], a: m.index!, b: b + (u ? u[0].length : 0), u: u ? UNIT(u[1]) : '' }; });
    all.forEach((l, i) => {
      if (l.k === 'x') return;
      let k: ScanKey = l.k; if (k === 'fatPct' && l.u === 'kg') k = 'fatMass'; else if (k === 'fatMass' && l.u === '%') k = 'fatPct';
      const empty = (x: number) => !/\d/.test(line.slice(all[x].b, all[x + 1]?.a)); let first = i, last = i;
      while (first > 0 && empty(first - 1)) first--; while (last < all.length - 1 && empty(last)) last++;
      const size = last - first + 1, at = i - first, own = line.slice(all[last].b, all[last + 1]?.a), own1 = /\d/.test(own);
      const t = toks(own1 ? own : lines[n + side] && ![...lines[n + side].matchAll(LABEL)].length ? lines[n + side] : ''); const cand = size > 1 ? (t.length === size ? [t[at]] : t.filter((x) => x.u && FIT[k].u.includes(x.u))) : t;
      for (const c of cand) { // a percentage under "Body fat" is fat %, kilos are fat mass; same idea for muscle and water
        if (k === 'fatPct' && c.u === 'kg') { if (ok('fatMass', c)) f.fatMass ??= c.v; continue; }
        if (k === 'smm' && (c.u === '%' || l.u === '%')) { if (c.v > 10 && c.v < 70) pct.smm ??= c.v; continue; }
        if (k === 'water' && (c.u === 'l' || c.u === 'kg' || l.u === 'l' || l.u === 'kg')) { if (c.v > 10 && c.v < 100) litres.water ??= c.v; continue; }
        if (ok(k, c)) { if (f[k] == null) { f[k] = c.v; good += c.u ? 1.5 : 1; } break; }
      }
    });
  });
  const r = (x: number, d = 10) => Math.round(x * d) / d, w = f.weight;
  if (w) { if (f.smm == null && pct.smm) f.smm = r((w * pct.smm) / 100); if (f.water == null && litres.water) f.water = r((litres.water / w) * 100); if (f.fatPct == null && f.fatMass) f.fatPct = r((f.fatMass / w) * 100); }
  if (w && f.fatPct && f.fatMass && Math.abs((w * f.fatPct) / 100 - f.fatMass) < 0.6) good += 2; if (w && f.lean && f.fatMass && Math.abs(w - f.fatMass - f.lean) < 0.6) good += 2;
  return { f, good };
}

export function parseScan(raw: string): ScanFound {
  let text = raw.toLowerCase().replace(/(\d),(\d{3})(?!\d)/g, '$1$2').replace(/(\d),(\d)/g, '$1.$2').replace(/\bkq\b/g, 'kg').replace(/(\d)\s*kq\b/g, '$1kg').replace(/[|\t:=•·]/g, ' ');
  const date = dateOf(text); for (const re of DATES) text = text.replace(re, ' '); text = text.replace(/\b\d{1,2}\s\d{2}(?:\s\d{2})?\s*(?:am|pm)\b/g, ' ');
  const lines = text.split(/\n+/).map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => /[a-z0-9]/.test(l)), a = read(lines, 1), b = read(lines, -1), f = (b.good > a.good ? b : a).f;
  for (const k of Object.keys(f) as ScanKey[]) f[k] = Math.round(f[k]! * 100) / 100;
  if (date) f.date = date; return f;
}
export const scanScore = (f: ScanFound) => Object.keys(f).filter((k) => k !== 'date').length;
