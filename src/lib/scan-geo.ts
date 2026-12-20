// BODY REPORT → numbers, by looking at WHERE things are on the page (works for any layout: InBody sheets with two columns and bars, app cards, tiles, tables).
// 1. read the whole page once and find the names (Weight, BMI, PBF …)   2. zoom into the strip next to each name and read it again
// 3. the readings vote (mergeScans), and numbers that agree with each other win. No browser code here: `ocr` is passed in, so node can test it.
import { dateOf, FIT, keyAt, LABEL, mergeScans, parseScan, scanScore, UNIT, WHOLE, type ScanFound, type ScanKey, type Unit } from './scan-parse';
export type Word = { t: string; x0: number; y0: number; x1: number; y1: number }; // in pixels of the picture
export type Rect = { x: number; y: number; w: number; h: number };
// turn = degrees (quarter turns for a sideways photo, plus a little to make a tilted one straight); zoom = how much to enlarge the part
export type Ocr = { size(turn: number): { W: number; H: number }; read(o: { block: boolean; rect: Rect; zoom: number; turn: number }): Promise<{ text: string; words: Word[] }>; lanes: number };
type Lab = Word & { k: ScanKey | 'x' | 'height' | 'age'; u: Unit; h: number };
type Num = Word & { v: number; u: Unit; dec: boolean; h: number };
const cy = (w: Word) => (w.y0 + w.y1) / 2, KEYS = Object.keys(FIT) as ScanKey[];

// words that stand close together on one line
function phrases(words: Word[]): (Word & { ws: Word[] })[] {
  const out: (Word & { ws: Word[] })[] = [];
  for (const w of [...words].filter((x) => x.t.trim()).sort((a, b) => a.x0 - b.x0)) {
    const h = w.y1 - w.y0, p = out.filter((q) => { const l = q.ws.at(-1)!, lh = l.y1 - l.y0, H = Math.max(Math.min(h, lh * 1.6), Math.min(lh, h * 1.6)); return Math.abs(cy(l) - cy(w)) < H * 0.5 && w.x0 - l.x1 < H * 1.1 && w.x0 - l.x1 > -H * 0.5; }).sort((a, b) => b.x1 - a.x1)[0];
    if (p) { p.ws.push(w); p.t += ' ' + w.t; p.x1 = Math.max(p.x1, w.x1); p.y0 = Math.min(p.y0, w.y0); p.y1 = Math.max(p.y1, w.y1); } else out.push({ ...w, ws: [w] });
  }
  return out;
}
const mid = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];

function labels(ps: ReturnType<typeof phrases>): Lab[] {
  return ps.flatMap((p) => {
    let at = 0; const marks = p.ws.map((w) => { const a = at; at += w.t.length + 1; return { a, b: a + w.t.length, w }; }), t = p.t.toLowerCase().replace(/[—_|]/g, ' ');
    const found = [...t.matchAll(LABEL)].map((m) => ({ k: keyAt(m) as Lab['k'], a: m.index!, b: m.index! + m[0].length })), hm = /\bheight\b/.exec(t);
    if (hm) { const i = found.findIndex((f) => f.a === hm.index); if (i >= 0) found[i].k = 'height'; } const am = /(?<!body |metabolic |physical |biological )\bage\b/.exec(t); if (am) { const i = found.findIndex((f) => f.k === 'x' && f.a <= am.index && f.b >= am.index + 3); if (i >= 0) found[i].k = 'age'; }
    return found.map((f) => { const ws = marks.filter((m) => m.a < f.b && m.b > f.a).map((m) => m.w), u = /^\W*(kgs?|lbs?|%|kcal|years?|l|cm)\b/.exec(t.slice(f.b)) ?? /^\W*(%)/.exec(t.slice(f.b));
      return { k: f.k, u: u ? UNIT(u[1]) : '', t: t.slice(f.a, f.b), x0: ws[0].x0, x1: ws.at(-1)!.x1, y0: Math.min(...ws.map((w) => w.y0)), y1: Math.max(...ws.map((w) => w.y1)), h: mid(ws.map((w) => w.y1 - w.y0)) }; });
  });
}

// numbers with their unit; "83." + "2" is one number, "(62.1~84.1)" is the normal range and "+0.4" a change: both are skipped
function numbers(ps: ReturnType<typeof phrases>): Num[] {
  const out: Num[] = [];
  for (const p of ps) {
    let range = false;
    p.ws.forEach((w, i) => {
      let t = w.t.toLowerCase().replace(/[[\]|{}“”"'«»]/g, '').replace(/,/g, '.').replace(/(\d)_(\d)/, '$1.$2').replace(/(\d)[i1l|]b$/, '$1lb'); const next = p.ws[i + 1], prev = out.at(-1);
      if (/^\(\s*[^a-z%]*\d/.test(t) || (t === '(' && next && /\d/.test(next.t))) range = true;
      const skip = range || /[~–—]|\d-\d/.test(t) || (next && /^[-~–—]/.test(next.t)) || (i > 0 && /^[-~–—]$/.test(p.ws[i - 1].t)) || /^[+±↑↓▲▼-]\d/.test(t) || /\d:\d\d/.test(t) || /\d{5,}/.test(t) || /\d\.\d+\./.test(t); if (/\)/.test(t)) range = false; if (skip) return;
      t = t.replace(/\(\)$/, '0').replace(/(\d\.\d)[1i]?[kx]?g$/, '$1kg');
      t = t.replace(/^(\d{1,2})a$/, '$1'); // a lone digit with a speck beside it
      const tail = /^(\d)(?=[a-z]{1,3}$)/.exec(t); if (tail && prev && /\.$/.test(prev.t)) t = tail[1]; // "88." + "4cn"
      const m = /^(\d+(?:\.\d*)?)\s*(kgs?|lbs?|%|kcal|cal|cm|l|g|yrs?|years?|y)?\b\)?/.exec(t); if (!m) { if (/^(\()?\)$/.test(t) && prev?.t.endsWith('.')) { prev.v = +(prev.t + '0'); prev.t += '0'; } return; }
      if (m[0].length < t.length - 3) return;
      if (prev && (/\.$/.test(prev.t) || (/^\d{2,3}$/.test(prev.t) && !prev.u && /^\d$/.test(m[1]))) && prev.x1 <= w.x0 && w.x0 - prev.x1 < (w.y1 - w.y0) * 1.1 && Math.abs(cy(prev) - cy(w)) < prev.h * 0.6 && !/\./.test(m[1])) { const d = /^\d{1,2}$/.test(m[1]) ? m[1] : m[1][0]; prev.t += (prev.t.endsWith('.') ? '' : '.') + d; prev.v = +prev.t; prev.x1 = w.x1; prev.dec = true; prev.u ||= m[2] === 'g' ? 'kg' : UNIT(m[2]); return; }
      if (prev && /^[1-4]$/.test(prev.t) && /^\d{3}$/.test(m[1]) && w.x0 > prev.x1 && w.x0 - prev.x1 < (w.y1 - w.y0) * 0.9 && Math.abs(cy(prev) - cy(w)) < prev.h * 0.6 && (m[2] === 'kcal' || /^\W*k[ce]al/i.test(next?.t ?? ''))) { prev.t += m[1]; prev.v = +prev.t; prev.x1 = w.x1; prev.u = 'kcal'; return; } // "1 284 kcal"
      const u = m[2] ?? (next && next.x0 - w.x1 < (w.y1 - w.y0) * 3 ? /^\W*(kgs?|ky|k9|[li1|]bs?|%|kcal|keal|cal|cm|l|years?|yrs?)\W*$/i.exec(next.t)?.[1]?.toLowerCase().replace(/^k[y9]$/, 'kg').replace(/^[i1|]b/, 'lb').replace('keal', 'kcal') : undefined);
      out.push({ ...w, t: m[1], v: /^(lb)/.test(u ?? '') ? +m[1] * 0.45359 : +m[1], u: u === 'g' ? 'kg' : UNIT(u), dec: /\.\d/.test(m[1]), h: w.y1 - w.y0 });
    });
  }
  // the scale above a bar: four or more rising numbers in one row
  const bad = new Set<Num>(), byX = [...out].sort((a, b) => a.x0 - b.x0);
  for (const a of byX) { if (bad.has(a)) continue; const run = [a]; for (const b of byX) { const l = run.at(-1)!; if (b.x0 > l.x1 && b.v > l.v && Math.abs(cy(b) - cy(l)) < Math.max(a.h, b.h) * 0.5 + (b.x0 - l.x1) * 0.04 && b.x0 - l.x1 < a.h * 9) run.push(b); } if (run.length >= 4) run.forEach((x) => bad.add(x)); }
  const all = ps.flatMap((p) => p.ws), by = (n: Num, re: RegExp, left: boolean) => all.some((w) => re.test(w.t) && Math.abs(cy(w) - cy(n)) < n.h && (left ? w.x1 <= n.x0 && n.x0 - w.x1 < n.h * 8 : w.x0 >= n.x1 && w.x0 - n.x1 < n.h * 8));
  return out.filter((n) => !bad.has(n) && !(by(n, /^low$/i, true) && by(n, /^high$/i, false))); // "Low 10 High" is the scale, not the result
}

const fits = (k: Lab['k'], n: Num, l: Lab): boolean => { if (k === 'x') return false; if (k === 'height') return n.v >= 120 && n.v <= 230; if (k === 'age') return n.v >= 10 && n.v <= 95 && !n.dec && (!n.u || n.u === 'y'); const f = FIT[k], u = n.u || l.u;
  if (k === 'fatPct' && u === 'kg') return n.v > 1; if (k === 'fatMass' && u === '%') return n.v > 2; if ((k === 'smm' || k === 'muscle' || k === 'protein') && u === '%') return n.v > 5 && n.v < 95; if (k === 'water' && (u === 'l' || u === 'kg')) return n.v > 10;
  return (!n.u || f.u.includes(n.u)) && n.v >= f.r[0] && n.v <= f.r[1]; };

// which number belongs to which name. up = the number stands above its name (some app tiles)
function match(labs: Lab[], nums: Num[], up: boolean, only?: Lab): { f: ScanFound; good: number } {
  const best = new Map<Lab, { n: Num; c: number }>();
  // three or more results after one name = a history row with old results, not today's
  const old = new Set<Num>(); for (const l of labs) { const row = nums.filter((n) => n.dec && n.x0 > l.x1 && Math.abs(cy(n) - cy(l)) < l.h * 1.6 + (n.x0 - l.x1) * 0.04 && !labs.some((o) => o !== l && o.x0 > l.x1 && o.x0 < n.x0 && Math.abs(cy(o) - cy(n)) < l.h * 1.6)); if (row.length > 2) row.forEach((n) => old.add(n)); }
  for (const n of nums) {
    if (old.has(n)) continue; let win: Lab | undefined, cost = 9;
    for (const l of labs) {
      const h = Math.max(6, l.h), dy = (cy(n) - cy(l)) / h, right = n.x0 >= l.x1 - h * 0.3, over = n.x0 < l.x1 + h * 3 && n.x1 > l.x0 - h, dx = Math.max(0, n.x0 - l.x1) / h, tilt = dx * 0.045;
      let c = 99; if (right && Math.abs(dy) < 0.75 + tilt) c = Math.abs(dy) * 0.8 + dx * 0.02; else if (right && dy > 0 && dy < 2.2 + tilt) c = 0.9 + dy * 0.8 + dx * 0.02;
      if (over && (up ? dy < -0.7 && dy > -4.5 : dy > 0.7 && dy < 4.5)) c = Math.min(c, 0.8 + Math.abs(dy) * 0.45 + Math.abs(n.x0 - l.x0) / h / 12);
      if (right && c < 90 && labs.some((o) => o !== l && o.x0 > l.x1 && o.x0 < n.x0 && Math.abs(cy(o) - cy(n)) < h * 1.2 && !(o.k === l.k))) c += 4; // another name stands in between
      if (c < cost && (c < 5)) { cost = c; win = l; }
    }
    if (!win || (only && win !== only && win.k !== only.k) || !fits(win.k, n, win) || (win.k === 'age' && cost > 1.9)) continue;
    const c = win.k === 'age' ? Math.abs(n.x0 - win.x0) / Math.max(6, win.h) : win.k === 'whr' ? (n.dec ? 0 : 3) + Math.abs(n.x0 - win.x0) / Math.max(6, win.h) : cost - (n.u ? 0.6 : 0) - (n.dec ? 0.5 : 0) - Math.min(1.2, (n.h / Math.max(6, win.h) - 0.6) * 0.5), was = best.get(win); if (!was || c < was.c) best.set(win, { n, c });
  }
  const f: ScanFound = {}, cost: Partial<Record<string, number>> = {}, part: Partial<Record<'smm' | 'muscle' | 'protein', number>> = {}; let litres = 0, good = 0;
  for (const [l, { n, c }] of best) {
    let k = l.k as ScanKey | 'height' | 'age'; const u = n.u || l.u; if (k === 'fatPct' && u === 'kg') k = 'fatMass'; else if (k === 'fatMass' && u === '%') k = 'fatPct';
    if ((k === 'smm' || k === 'muscle' || k === 'protein') && u === '%') { part[k] ??= n.v; continue; } if (k === 'water' && (u === 'l' || u === 'kg')) { litres ||= n.v; continue; }
    if (cost[k] == null || c < cost[k]!) { f[k] = n.v; cost[k] = c; } good += n.u ? 1.5 : 1;
  }
  const r = (x: number) => Math.round(x * 10) / 10, w = f.weight; if (w) { for (const k of ['smm', 'muscle', 'protein'] as const) if (f[k] == null && part[k]) f[k] = r((w * part[k]!) / 100); if (f.water == null && litres && litres < w * 0.8) f.water = r((litres / w) * 100); if (f.fatMass && f.fatPct && Math.abs((w * f.fatPct) / 100 - f.fatMass) < 0.3) good += 3; }
  if (litres) (f as { litres?: number }).litres = litres; return { f, good };
}

const scoreIn = (t: string) => { const m = /score[^\d]*(\d{2})\D?1?\D?100?/.exec(t.toLowerCase().replace(/\s+/g, '')); return m ? +m[1] : undefined; };
const heightIn = (t: string) => { const m = /(?<!\d)(1[2-9]\d|2[0-2]\d)(?:[.,]\s?(\d))?\s?[ce]{1,2}[mn]\b/i.exec(t) ?? /(?<!\d)(1[2-9]\d|2[0-2]\d)[.,]\s?(\d)\s?[ce]\b/i.exec(t); return m ? +`${m[1]}.${m[2] ?? 0}` : undefined; };

export async function readPage(ocr: Ocr, step: (part: number) => void = () => {}): Promise<{ scan: ScanFound; texts: string[] }> {
  type Page = { W: number; H: number; turn: number; text: string; ps: ReturnType<typeof phrases>; labs: Lab[]; n: number };
  const texts: string[] = [], clip = (t: string) => { const cut = t.search(/composition history/i); return cut > 0 ? t.slice(0, cut) : t; };
  const whole = async (turn: number, block = false, side = 0) => { // a big page is read in bands side by side: same result, less waiting
    const { W, H } = ocr.size(turn), lo = Math.min(W, H), hi = Math.max(W, H), zoom = Math.min(Math.max((side || (hi / lo > 2 ? 1080 : 1600)) / lo, Math.min(1, 2400 / hi)), Math.sqrt(5e6 / (W * H)));
    if (block || ocr.lanes < 2 || W * H * zoom * zoom < 1.6e6) return { W, H, ...(await ocr.read({ block, rect: { x: 0, y: 0, w: W, h: H }, zoom, turn })) };
    const n = Math.min(4, ocr.lanes), o = Math.min(H * 0.04, 100), band = (i: number) => (H * i) / n, parts = await Promise.all(Array.from({ length: n }, (_, i) => { const y = Math.max(0, band(i) - o); return ocr.read({ block, rect: { x: 0, y, w: W, h: Math.min(H, band(i + 1) + o) - y }, zoom, turn }); }));
    return { W, H, text: parts.map((p) => p.text).join('\n'), words: parts.flatMap((p, i) => p.words.filter((w) => cy(w) >= band(i) && cy(w) < band(i + 1))) };
  };
  const look = async (turn: number): Promise<Page> => { const p = await whole(turn); let ps = phrases(p.words); const hist = ps.find((x) => /(?:sition|tion|composi\w*)\s*hist|^\W*history\b/i.test(x.t)); // old results at the bottom of the sheet are not today's
    if (hist) ps = ps.filter((x) => cy(x) < hist.y0); const labs = labels(ps); return { W: p.W, H: p.H, turn, text: p.text, ps, labs, n: new Set(labs.filter((x) => x.k !== 'x').map((x) => x.k)).size }; };
  step(0.02); let page = await look(0);
  if (page.n < 2) for (const t of [90, 270, 180]) { const b = await look(t); if (b.n > page.n) page = b; if (page.n > 2) break; }
  // a tilted photo: make the lines level and read again
  const lean = page.ps.filter((p) => p.ws.length > 1 && p.x1 - p.x0 > (p.y1 - p.y0) * 5).map((p) => (cy(p.ws.at(-1)!) - cy(p.ws[0])) / (p.ws.at(-1)!.x0 - p.ws[0].x0 || 1)), slope = lean.length > 5 ? mid(lean) : 0;
  if (Math.abs(slope) > 0.017 && Math.abs(slope) < 0.35) { texts.push(page.text); step(0.2); const b = await look(page.turn - (Math.atan(slope) * 180) / Math.PI); if (b.n >= page.n - 1) page = b; }
  const { W, H, turn } = page; let labs = page.labs; const nums = numbers(page.ps); texts.push(page.ps.map((x) => x.t).join('\n'), page.text); step(0.4);
  // a number with an unreadable name beside it: zoom in to read the name
  const named = (n: Word) => labs.some((l) => cy(n) > l.y0 - l.h && cy(n) < l.y1 + l.h * 2.4 && l.x0 < n.x0);
  for (const n of nums.filter((q) => !named(q) && (q.dec || q.u)).slice(0, 8)) { const p = page.ps.filter((q) => q.x1 < n.x0 && Math.abs(cy(q) - cy(n)) < n.h * 1.6 && !/\d/.test(q.t) && q.t.length < 24).sort((a, b) => a.x0 - b.x0)[0]; if (!p) continue;
    const h = Math.max(8, p.y1 - p.y0), x = Math.max(0, p.x0 - h * 0.6), y = Math.max(0, p.y0 - h * 0.7), o = await ocr.read({ block: true, rect: { x, y, w: Math.min(W - x, p.x1 - p.x0 + h * 3), h: Math.min(H - y, h * 2.4) }, zoom: Math.min(6, Math.max(0.5, 36 / h)), turn }); labs = [...labs, ...labels(phrases(o.words))]; }
  const seen: ScanFound[] = [], one = match(labs, nums, false), two = match(labs, nums, true), up = two.good > one.good + 1, first = (up ? two : one).f; seen.push(first);
  const day = (t: string) => dateOf(t.toLowerCase().replace(/(\d)\s*[.,]\s*(?=\d)/g, '$1.')) ?? dateOf(t.toLowerCase()), date = day(texts.join('\n')); let height = first && heightIn(texts.join('\n'));
  const votes = (k: ScanKey) => { const m = new Map<number, number>(); for (const f of seen) if (f[k] != null) m.set(f[k]!, (m.get(f[k]!) ?? 0) + 1); return Math.max(0, ...m.values()); };
  // numbers that prove each other in the first reading need no second look
  const proved = new Set<string>(), { weight: w1, fatPct: p1, fatMass: m1, lean: l1, bmi: b1 } = first, near = (a: number, b: number, d: number) => Math.abs(a - b) <= d;
  if (w1 && m1 && p1 && near((w1 * p1) / 100, m1, 0.07)) ['weight', 'fatMass', 'fatPct'].forEach((k) => proved.add(k)); if (w1 && m1 && l1 && near(w1 - m1, l1, 0.11)) ['weight', 'fatMass', 'lean'].forEach((k) => proved.add(k));
  if (w1 && b1 && height && near(w1 / (height / 100) ** 2, b1, 0.06)) ['weight', 'bmi'].forEach((k) => proved.add(k));
  // zoom in on every other name, the ones with a number beside them first
  const todo = labs.filter((l) => l.k !== 'x' && l.k !== 'height' && l.k !== 'age' && !proved.has(l.k)), beside = new Map(todo.map((l) => [l, nums.some((n) => Math.abs(cy(n) - cy(l)) < l.h * 2.4 && n.x1 > l.x0 && fits(l.k, n, l)) ? 0 : 1])); todo.sort((a, b) => beside.get(a)! - beside.get(b)!); let done = 0, next = 0;
  // numbers that agree with each other by now (the body's sums) need no more looks
  const sure = (k: ScanKey) => { const { best: b } = mergeScans([...seen, ...(height ? [{ height }] : [])]), { weight: w, fatMass: m, fatPct: p, lean: f } = b, sum = !!(w && m && ((p && seen.some((s) => s.fatPct === p) && near((w * p) / 100, m, 0.07)) || (f && seen.some((s) => s.lean === f) && near(w - m, f, 0.11))));
    if (k === 'weight' || k === 'fatMass' || k === 'fatPct' || k === 'lean') return sum && b[k] != null && seen.some((s) => s[k] != null); if (k === 'bmi') return !!(sum && height && b.bmi && seen.some((s) => s.bmi === b.bmi) && near(w! / (height / 100) ** 2, b.bmi, 0.06)); return k === 'bmr' && sum && !!b.bmr && near(370 + 21.6 * (w! - m!), b.bmr, 3); };
  const strip = async (l: Lab) => {
    if (votes(l.k as ScanKey) >= 2 || sure(l.k as ScanKey)) return; // read the same way twice already
    const h = Math.max(8, l.h), k = l.k as ScanKey, right = Math.min(W, ...labs.filter((o) => o !== l && o.k !== l.k && o.x0 > l.x1 + h && cy(o) > l.y0 - h * 1.2 && cy(o) < l.y1 + h * 2.4).map((o) => o.x0 - h * 0.6));
    const below = Math.min(H, l.y1 + h * 5.2, ...labs.filter((o) => o.y0 > l.y1 + h * 0.8 && o.x0 < l.x1 && o.x1 > l.x0 && o.k !== l.k).map((o) => o.y0 - h * 0.15)), top = Math.max(0, l.y0 - h * (up ? 4.5 : 0.7));
    const wide = nums.filter((n) => n.x0 < l.x0 && n.x1 > l.x0 - h && Math.abs(cy(n) - cy(l)) > h * 0.7 && (up ? cy(n) < cy(l) : cy(n) > cy(l)) && Math.abs(cy(n) - cy(l)) < h * 4.5).map((n) => n.x0 - n.h), x = Math.max(0, Math.min(l.x0 - h * 0.6, ...wide)), rect = { x, y: top, w: Math.min(W - x, Math.max(h * 4, right - x)), h: Math.min(H - top, Math.max(h * 2, (up ? l.y1 + h * 0.4 : below) - top)) }; let got = 0;
    for (const [zoom, block] of [[34, false], [46, false], [30, true], [58, false]] as const) {
      if ((zoom === 58 && (!got || votes(k) >= 2)) || (zoom !== 34 && sure(k))) break;
      const s = await ocr.read({ block, rect, zoom: Math.min(6, Math.max(0.5, zoom / h)), turn }), mine = labs.filter((o) => o.x1 > rect.x && o.x0 < rect.x + rect.w && o.y1 > rect.y - h && o.y0 < rect.y + rect.h + h), { f } = match(mine, numbers(phrases(s.words)), up, l); texts.push(s.text);
      if (k === 'score') { const v = scoreIn(s.text); if (v) f.score = v; else delete f.score; } if (k === 'visceral') { const m = /level\W*\n?\W*(\d{1,2})\b(?!\s*[/-])/i.exec(s.text.replace(/visceral fat level/i, '')); if (m) f.visceral = +m[1]; }
      const w = first.weight, lit = (f as { litres?: number }).litres; if (lit && w && lit < w * 0.8) f.water = Math.round((lit / w) * 1000) / 10;
      seen.push(f); const v = f[k]; if (v == null) { if (!got && votes(k)) break; continue; } got++;
      if (seen.filter((q) => q[k] === v).length >= 2 && !(Number.isInteger(v) && !WHOLE.includes(k) && /(?:^|\s)\d+\.(?!\d)/.test(s.text))) break;
    }
  };
  await Promise.all(Array.from({ length: ocr.lanes }, async () => { while (next < todo.length) { await strip(todo[next++]); step(0.4 + (0.5 * ++done) / todo.length); } }));
  for (const f of seen) delete (f as { litres?: number }).litres;
  height ??= heightIn(texts.join('\n')); const am = /(?:^|\n|\|)\s*age\s*[:|]?\s*(\d{2})\b(?!\s*[.,]\d)/i.exec(texts.join('\n')); if (am && +am[1] > 9 && first.age == null) first.age = +am[1];
  const words = texts.join(' ').toLowerCase(), fem = /\bfemale\b/.test(words), man = /\b(?:m|iv|iy|rn|v)i?ale\b/.test(words); seen.push({ ...(fem !== man ? { sex: fem ? ('f' as const) : ('m' as const) } : {}), ...(height ? { height } : {}), ...(date ? { date } : {}) });
  // a whole second reading is slow, so only when the main numbers are missing or do not agree with each other
  let out = mergeScans(seen); const weak = () => { const b = out.best, names = new Set(labs.map((l) => l.k)); return scanScore(b) < 3 || (['weight', 'bmi', 'fatPct', 'fatMass', 'smm'] as const).some((k) => names.has(k) && b[k] == null) || !!(b.weight && b.fatPct && b.fatMass && Math.abs((b.weight * b.fatPct) / 100 - b.fatMass) > 0.3); };
  if (weak()) for (const s of [0, 760]) { const p = await whole(turn, true, s); texts.push(p.text); const f = parseScan(clip(p.text)); if (f.height) height ??= f.height; seen.push(f); out = mergeScans(seen); step(s ? 1 : 0.95); if (!weak()) break; }
  return { scan: out.best, texts };
}
