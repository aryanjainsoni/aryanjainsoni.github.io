// HUMANIZER + HUMAN SCORE for LinkedIn drafts — a JavaScript port of li-human (humanize.py + detect.py) from
// https://github.com/Jakeschincariol/linkedin-agent-skill (MIT, Jake Schincariol). Runs in the browser; nothing is sent anywhere.
// humanize(): 1 invisible chars · 2 typography (em dash, curly quotes…) · 3 stock "AI" words → plain words.
//             Structural tells (not just X, it's Y · triads · hashtag walls…) are FLAGGED, never auto-rewritten.
// detect():   five local checks, 0–100, higher = more human. Honest: heuristics, not GPTZero/Originality.
import LEX from '../data/slop.json';

type Entry = { find: string; replace: string; family: string };
type Struct = { id: string; name: string; regex: string; flags: string; fix: string };
const lex = LEX as unknown as { invisible: { cp: string; name: string; action: string }[]; typographic: { from: string; name: string; to: string }[]; words: Entry[]; phrases: Entry[]; structures: Struct[] };

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const URL_RE = /https?:\/\/\S+|www\.\S+|\S+@\S+\.\S+/g;
const SENT_RE = /[^.!?\n]+[.!?]*/g;
const CF = /\p{Cf}/gu;
const wordRe = (find: string) => new RegExp('\\b' + esc(find).replace(/\\? /g, '\\s+') + '\\b', 'gi');
const LEXICON = [...lex.phrases, ...lex.words].sort((a, b) => b.find.length - a.find.length).map((e) => ({ ...e, re: wordRe(e.find) }));
const STRUCTS = lex.structures.flatMap((s) => { try { return [{ ...s, re: new RegExp(s.regex, s.flags) }]; } catch { return []; } });
const count = (re: RegExp, t: string) => { re.lastIndex = 0; return (t.match(re) || []).length; };

export type Change = { what: string; to: string; n: number };
export type Flag = { name: string; n: number; fix: string };

function cpRe(spec: string) {
  const hex = (s: string) => String.fromCodePoint(parseInt(s.slice(2), 16));
  if (spec.includes('-')) { const [a, b] = spec.split('-'); return new RegExp('[' + hex(a) + '-' + hex(b) + ']', 'gu'); }
  return new RegExp(esc(hex(spec)), 'gu');
}
const matchCase = (src: string, repl: string) => (!repl ? repl : src.length > 1 && src === src.toUpperCase() && /[A-Z]/.test(src) ? repl.toUpperCase() : /^[A-Z]/.test(src) ? repl[0].toUpperCase() + repl.slice(1) : repl);

export function structures(text: string): Flag[] {
  const flags: Flag[] = STRUCTS.map((s) => ({ name: s.name, n: count(s.re, text), fix: s.fix })).filter((f) => f.n);
  const lens = (text.match(SENT_RE) || []).map((s) => s.trim().split(/\s+/).length).filter((n) => n > 2);
  if (lens.length >= 4) {
    const mean = lens.reduce((a, b) => a + b, 0) / lens.length, cv = Math.sqrt(lens.reduce((a, n) => a + (n - mean) ** 2, 0) / lens.length) / mean;
    if (cv < 0.35) flags.push({ name: `Uniform sentence length (variation ${cv.toFixed(2)})`, n: lens.length, fix: 'Break one sentence in half. Let another run long. Machines write even.' });
  }
  return flags;
}

export function humanize(input: string) {
  const urls: string[] = [];
  let t = input.replace(URL_RE, (m) => `\u0000URL${urls.push(m) - 1}\u0000`);
  const changes: Change[] = [];
  // 1 · invisible characters
  for (const e of lex.invisible) {
    const re = cpRe(e.cp), n = count(re, t);
    if (n) { changes.push({ what: e.name.toLowerCase(), to: e.action === 'delete' ? 'removed' : 'normal space', n }); t = t.replace(re, e.action === 'delete' ? '' : ' '); }
  }
  const stray = count(CF, t.replace(/\u0000/g, ''));
  if (stray) { changes.push({ what: 'other invisible characters', to: 'removed', n: stray }); t = t.replace(/(?!\u0000)\p{Cf}/gu, ''); }
  // 2 · typography
  for (const e of lex.typographic) {
    const n = t.split(e.from).length - 1; if (!n) continue;
    changes.push({ what: `${e.from} ${e.name.toLowerCase()}`, to: e.to.trim() || 'space', n });
    if (e.from === '—') t = t.replace(/\s*—\s*/g, ', ');
    else if (e.from === '–') t = t.replace(/\s*–\s*(?=\d)/g, '-').replace(/\s+–\s+/g, ', ').replace(/–/g, '-');
    else t = t.split(e.from).join(e.to);
  }
  t = t.replace(/,\s*([,.;:!?])/g, '$1').replace(/,\s*\n/g, '\n');
  // 3 · stock words → plain words (longest phrase first)
  for (const e of LEXICON) {
    const n = count(e.re, t); if (!n) continue;
    changes.push({ what: e.find, to: e.replace || '(cut)', n });
    t = t.replace(e.re, (m) => matchCase(m, e.replace));
  }
  t = t.replace(/[ \t]{2,}/g, ' ').replace(/^[ \t]*([,.;:])\s*/gm, '').replace(/[ \t]+([,.;:!?])/g, '$1').replace(/^[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n')
    .replace(/,\s*(also|so|still|basically|in the end)\s*,\s*/g, (_, w: string) => '. ' + w[0].toUpperCase() + w.slice(1) + ', ');
  urls.forEach((u, i) => { t = t.replace(`\u0000URL${i}\u0000`, u); });
  t = t.trim();
  return { text: t, changes, flags: structures(t) };
}

// ---------------- the five-check panel ----------------
const clamp = (n: number) => Math.max(0, Math.min(100, n));
const scale = (v: number, human: number, machine: number) => (human === machine ? 50 : clamp(((v - machine) / (human - machine)) * 100));
const words = (t: string) => t.match(/[A-Za-z']+/g) || [];
const sents = (t: string) => (t.match(SENT_RE) || []).map((s) => s.trim()).filter((s) => s.split(/\s+/).length > 2);
const pstdev = (a: number[]) => { const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, n) => x + (n - m) ** 2, 0) / a.length); };

export type Check = { name: string; score: number; detail: string };
export function detect(text: string) {
  const w = words(text), checks: Check[] = [];
  // BURSTINESS — humans vary sentence length hard
  const lens = sents(text).map((s) => s.split(/\s+/).length);
  if (lens.length < 4) checks.push({ name: 'Burstiness', score: 50, detail: 'too short to judge' });
  else { const m = lens.reduce((a, b) => a + b, 0) / lens.length, cv = m ? pstdev(lens) / m : 0; checks.push({ name: 'Burstiness', score: scale(cv, 0.7, 0.22), detail: `sentence-length variation ${cv.toFixed(2)} across ${lens.length} sentences (want 0.55+)` }); }
  // SPECIFICITY — numbers and names
  if (w.length < 25) checks.push({ name: 'Specificity', score: 50, detail: 'too short to judge' });
  else {
    const nums = count(/\b\d[\d,.]*%?\b|\$\d/g, text);
    const proper = new Set((text.match(/(?<![.!?]\s)(?<!^)\b[A-Z][a-z]{2,}\b/gm) || [])).size;
    const dens = ((nums + proper) * 100) / w.length;
    checks.push({ name: 'Specificity', score: scale(dens, 6, 0.5), detail: `${nums + proper} numbers / names, ${dens.toFixed(1)} per 100 words (want 4+)` });
  }
  // SLOP DENSITY — stock vocabulary
  { let hits = 0; const found: string[] = [];
    for (const e of LEXICON) { const n = count(e.re, text); if (n) { hits += n; found.push(e.find); } }
    const dens = w.length ? (hits * 100) / w.length : 0;
    checks.push({ name: 'Slop density', score: w.length ? scale(dens, 0, 4) : 50, detail: `${hits} stock terms${found.length ? ' (' + found.slice(0, 4).join(', ') + (found.length > 4 ? ', …' : '') + ')' : ''}` }); }
  // FINGERPRINT — characters a phone keyboard doesn't make
  { const inv = count(CF, text), em = text.split('—').length - 1, curly = (text.match(/[‘’“”]/g) || []).length, ell = text.split('…').length - 1, nb = (text.match(/[   ]/g) || []).length;
    const per1k = ((inv * 4 + em * 2 + curly + ell + nb) * 1000) / Math.max(text.length, 1);
    checks.push({ name: 'Fingerprint', score: scale(per1k, 0, 12), detail: `${inv} invisible, ${em} em dash, ${curly} curly quote, ${ell} ellipsis, ${nb} hard space` }); }
  // VOICE — contractions, I/you, and the shapes models default to
  if (w.length < 25) checks.push({ name: 'Voice', score: 50, detail: 'too short to judge' });
  else {
    const per = 100 / w.length, con = count(/\b\w+'(?:s|t|re|ve|ll|d|m)\b/gi, text) * per, pro = count(/\b(i|me|my|mine|we|us|our|you|your)\b/gi, text) * per;
    let tells = 0; STRUCTS.forEach((s) => (tells += count(s.re, text)));
    const bl = (text.match(/^\s*[-*•→]\s+(.+)$/gm) || []).map((l) => l.trim().split(/\s+/).length - 1);
    let score = scale(con, 3, 0) * 0.35 + scale(pro, 8, 1) * 0.35 + clamp(100 - tells * 22) * 0.3;
    if (bl.length >= 3 && pstdev(bl) < 1.6) score -= 12;
    checks.push({ name: 'Voice', score: clamp(score), detail: `${con.toFixed(1)} contractions, ${pro.toFixed(1)} I/you per 100 words, ${tells} structural tell${tells === 1 ? '' : 's'}` });
  }
  const scores = checks.map((c) => c.score), mean = scores.reduce((a, b) => a + b, 0) / scores.length, min = Math.min(...scores);
  const overall = mean * 0.6 + min * 0.4; // the weakest check drags the verdict: a detector only needs one signal
  const verdict = overall >= 70 && min >= 55 ? 'PASS' : overall >= 50 ? 'REVIEW' : 'FLAGGED';
  const weakest = checks.reduce((a, b) => (b.score < a.score ? b : a));
  return { checks, overall, verdict, weakest };
}
