// BODY REPORT → numbers. Takes the plain text of a BMI / InBody / gym / clinic report and finds age, sex, height, weight and BMI.
// Pure text in, values out (no browser code), so it can be tested with node. Used by src/lib/report-read.ts.
export type Found = { age?: number; sex?: 'm' | 'f'; h?: number; w?: number; bmi?: number; worked?: boolean };
type Key = 'age' | 'h' | 'w' | 'bmi';
type Tok = { v: number; u: '' | Key };

const LABEL = /\b(body\s*mass\s*index|b\.?m\.?i\b\.?|height|ht\b\.?|stature|body\s*weight|weight|wt\b\.?|age|sex|gender)/g;
const keyOf = (l: string): Key | 'sex' => (/mass|^b/.test(l) && !/weight/.test(l) ? 'bmi' : /^(h|st)/.test(l) ? 'h' : /w/.test(l) ? 'w' : l === 'age' ? 'age' : 'sex');
const RANGE: Record<Key, [number, number]> = { age: [13, 90], h: [120, 230], w: [30, 250], bmi: [10, 70] };
const fits = (k: Key, v: number) => v >= RANGE[k][0] && v <= RANGE[k][1];
// "ideal weight", "weight control", "fat free weight" … are not the person's weight
const NOT_BEFORE = /(ideal|target|normal|standard|healthy|goal|recommended|desirable|suggested|fat|free|lean|birth|under|over|max|min|metabolic|body)\W*$/, NOT_AFTER = /^\s*(control|range|management|loss|gain|to\s|for\s|category|status|group|history|chart)/;

function tokens(s: string, unit = ''): Tok[] {
  const t = s.replace(/\([^)]*\d\s*[-~–—][^)]*\)/g, ' ').replace(/\d+(?:\.\d+)?\s*[-~–—]\s*\d+(?:\.\d+)?/g, ' ').replace(/kg\s*\/\s*m\s*[²2^]*2?/g, ' '), out: Tok[] = []; // ranges and kg/m² go away first
  const re = /(\d)\s*(?:'|’|′|ft\b\.?|feet|foot)\s*(?:(\d{1,2}(?:\.\d+)?)\s*(?:"|”|″|''|in\b|inch(?:es)?)?)?|(\d+(?:\.\d+)?)\s*(kgs?\b|kilograms?|cms?\b|centimet\w+|met(?:er|re)s?\b|m\b|lbs?\b|pounds?|years?|yrs?\b|y\b|inch(?:es)?\b|%|kcal)?/g;
  for (const m of t.matchAll(re)) {
    if (m[1]) { out.push({ v: +m[1] * 30.48 + +(m[2] || 0) * 2.54, u: 'h' }); continue; }
    const v = +m[3], u = m[4] || unit;
    if (/^(%|kcal)/.test(u)) continue;
    if (/^(kg|kilo)/.test(u)) out.push({ v, u: 'w' }); else if (/^(lb|pound)/.test(u)) out.push({ v: v * 0.45359, u: 'w' });
    else if (/^(cm|cent)/.test(u)) out.push({ v, u: 'h' }); else if (/^inch/.test(u)) out.push({ v: v * 2.54, u: 'h' }); else if (/^m/.test(u) && v < 3) out.push({ v: v * 100, u: 'h' });
    else if (/^y/.test(u)) out.push({ v, u: 'age' }); else out.push({ v, u: '' });
  }
  return out;
}

export function parseReport(raw: string): Found {
  const lines = raw.toLowerCase().replace(/(\d),(\d)/g, '$1.$2').replace(/\bkq\b/g, 'kg').replace(/(\d)\s*crn\b/g, '$1 cm').replace(/[|\t]/g, ' ').split(/\n+/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const f: Found = {};
  lines.forEach((line, n) => {
    const all = [...line.matchAll(LABEL)].map((m) => ({ k: keyOf(m[0]), a: m.index!, b: m.index! + m[0].length }));
    all.forEach((l, i) => {
      if (l.k === 'sex' || f[l.k] != null) return;
      const k = l.k;
      if (k === 'w' && (NOT_BEFORE.test(line.slice(0, l.a)) || NOT_AFTER.test(line.slice(l.b)))) return;
      // labels that stand next to each other ("Height Weight" / "Age/Sex") share the values that follow them
      let first = i, last = i; const gap = (x: number) => !/\d/.test(line.slice(all[x].b, all[x + 1].a).replace(/m\s*[²2]/g, ''));
      while (first > 0 && gap(first - 1)) first--; while (last < all.length - 1 && gap(last)) last++;
      const group = all.slice(first, last + 1).filter((x) => x.k !== 'sex'), at = group.indexOf(l);
      const unit = /^\s*[([]\s*(kgs?|cms?|m|lbs?|years?|yrs?|inch(?:es)?)\s*[)\]]/.exec(line.slice(l.b))?.[1] ?? '';
      const find = (s: string) => { const t = tokens(s, group.length === 1 ? unit : ''), ok = (x?: Tok) => !!x && (!x.u || x.u === k) && fits(k, x.v);
        if (group.length > 1 && group.length === t.length && ok(t[at])) return t[at].v;
        return (t.find((x) => x.u === k && fits(k, x.v)) ?? t.find((x) => ok(x)))?.v; };
      const v = find(line.slice(all[last].b, all[last + 1]?.a)) ?? (/\d/.test(line.slice(all[last].b).replace(/m\s*[²2]/g, '')) ? undefined : find(lines[n + 1] ?? ''));
      if (v != null) f[k] = v;
    });
    if (!f.sex) { const s = /\b(?:sex|gender)\b\W*(?:age\b\W*)?(?:\d+\W*(?:y\w*)?\W*)?(female|male|f|m)\b/.exec(line) ?? /\b\d{2}\s*(?:y\w*)?\s*[/,]?\s*(female|male|f|m)\b/.exec(line); if (s) f.sex = s[1][0] as 'm' | 'f'; }
    if (f.age == null) { const a = /\b(\d{2})\s*(?:years?|yrs?|y)\b/.exec(line); if (a && fits('age', +a[1])) f.age = +a[1]; }
    if (f.w == null && /^\W*\d+(\.\d+)?\s*(kgs?|lbs?)\W*$/.test(line)) { const t = tokens(line)[0]; if (t && fits('w', t.v)) f.w = t.v; } // a weighing-machine slip
    if (f.h == null && /^\W*\d+(\.\d+)?\s*cms?\W*$/.test(line)) { const t = tokens(line)[0]; if (t && fits('h', t.v)) f.h = t.v; }
  });
  if (!f.sex) { const t = lines.join(' '), a = /\bfemale\b/.test(t), b = /\bmale\b/.test(t); if (a !== b) f.sex = a ? 'f' : 'm'; }
  if (f.h == null && f.w && f.bmi) { const h = Math.sqrt(f.w / f.bmi) * 100; if (fits('h', h)) { f.h = h; f.worked = true; } }
  if (f.age != null) f.age = Math.round(f.age); if (f.h != null) f.h = Math.round(f.h * 2) / 2; if (f.w != null) f.w = Math.round(f.w * 10) / 10;
  return f;
}
export const score = (f: Found) => (f.h ? 2 : 0) + (f.w ? 2 : 0) + (f.age ? 1 : 0) + (f.sex ? 1 : 0);
