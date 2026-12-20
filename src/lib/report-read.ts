// Reads a report photo or PDF ON THE DEVICE: nothing is uploaded. Both readers load only when someone picks a file.
// Photos: Tesseract (files in public/vendor/ocr, about 7 MB, kept by the browser), guided by src/lib/scan-geo.ts. PDFs: pdf.js text first, picture of the page if it is a scan.
import { parseReport, type Found } from './report-parse';
import { parseScan, scanScore, type ScanFound } from './scan-parse';
import { readPage, type Ocr } from './scan-geo';
import { cleanGrey } from './scan-clean';
type Step = (text: string, part?: number) => void;
type Read = { scan: ScanFound; texts: string[] };
const DIR = '/vendor/ocr';

// one part of the picture, enlarged and cleaned
function clean(src: HTMLCanvasElement, r: { x: number; y: number; w: number; h: number }, k: number) {
  const W = Math.max(8, Math.round(r.w * k)), H = Math.max(8, Math.round(r.h * k)), d = src.getContext('2d')!.getImageData(r.x, r.y, r.w, r.h).data, grey = new Uint8Array(r.w * r.h);
  for (let i = 0; i < grey.length; i++) grey[i] = d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114;
  const o = cleanGrey(grey, r.w, r.h, W, H), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!, I = g.createImageData(W, H);
  for (let i = 0; i < o.length; i++) { I.data[i * 4] = I.data[i * 4 + 1] = I.data[i * 4 + 2] = o[i]; I.data[i * 4 + 3] = 255; } g.putImageData(I, 0, 0); return c;
}

async function ocr(src: CanvasImageSource, w0: number, h0: number, step: Step): Promise<Read> {
  step('Getting the reader ready', 0.02);
  const { createWorker, OEM, PSM } = await import('tesseract.js'), fit = Math.min(1, Math.sqrt(9e6 / (w0 * h0))), w = w0 * fit, h = h0 * fit; // phones limit how big a canvas may be
  type W = Awaited<ReturnType<typeof createWorker>>; const lanes = Math.max(1, Math.min(4, (navigator.hardwareConcurrency ?? 2) >> 1)) /* readers side by side */, idle: W[] = [], wait: ((w: W) => void)[] = [], all: Promise<W>[] = [];
  const make = () => { const p = createWorker('eng', OEM.LSTM_ONLY, { workerPath: `${DIR}/worker.min.js`, corePath: DIR, langPath: DIR, workerBlobURL: false }); all.push(p); return p; };
  const take = async () => idle.pop() ?? (all.length < lanes ? make() : new Promise<W>((r) => wait.push(r))), give = (x: W) => { const n = wait.shift(); if (n) n(x); else idle.push(x); };
  const size = (turn: number) => { const a = (turn * Math.PI) / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return { W: Math.round(w * c + h * s), H: Math.round(w * s + h * c) }; };
  let held: { turn: number; c: HTMLCanvasElement } | undefined; // the picture, turned; only the last one is kept
  const turned = (turn: number) => { if (held?.turn === turn) return held.c; const { W, H } = size(turn), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true })!; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.translate(W / 2, H / 2); g.rotate((turn * Math.PI) / 180); g.drawImage(src, -w / 2, -h / 2, w, h); held = { turn, c }; return c; };
  const read: Ocr['read'] = async ({ block, rect, zoom: k, turn }) => {
    const { W, H } = size(turn), x0 = Math.floor(rect.x), y0 = Math.floor(rect.y), r = { x: x0, y: y0, w: Math.max(1, Math.min(Math.round(rect.w), W - x0)), h: Math.max(1, Math.min(Math.round(rect.h), H - y0)) };
    const pic = clean(turned(turn), r, k), x = await take();
    try { await x.setParameters({ tessedit_pageseg_mode: block ? PSM.SINGLE_BLOCK : PSM.SPARSE_TEXT }); const d = (await x.recognize(pic, {}, { text: true, blocks: true })).data;
      return { text: d.text, words: (d.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words.map((q) => ({ t: q.text, x0: q.bbox.x0 / k + r.x, x1: q.bbox.x1 / k + r.x, y0: q.bbox.y0 / k + r.y, y1: q.bbox.y1 / k + r.y }))))) }; } finally { give(x); }
  };
  try { return await readPage({ size, read, lanes }, (p) => step('Reading your report', p)); } finally { for (const p of await Promise.allSettled(all)) if (p.status === 'fulfilled') await p.value.terminate(); }
}

async function pdf(file: File, step: Step): Promise<Read> {
  step('Opening the PDF');
  const [lib, url] = await Promise.all([import('pdfjs-dist/legacy/build/pdf.min.mjs') as Promise<typeof import('pdfjs-dist')>, import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')]);
  lib.GlobalWorkerOptions.workerSrc = url.default;
  const task = lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false } as never), doc = await task.promise;
  try {
    const rows: string[] = [];
    for (let n = 1; n <= Math.min(3, doc.numPages); n++) {
      const items = (await (await doc.getPage(n)).getTextContent()).items.flatMap((i) => ('str' in i && i.str.trim() ? [{ s: i.str, x: i.transform[4] as number, y: i.transform[5] as number }] : [])).sort((a, b) => b.y - a.y);
      let row: typeof items = []; const flush = () => { if (row.length) rows.push(row.sort((a, b) => a.x - b.x).map((i) => i.s).join(' ')); row = []; };
      for (const i of items) { if (row.length && Math.abs(row[0].y - i.y) > 4) flush(); row.push(i); } flush();
    }
    const text = rows.join('\n'), scan = parseScan(text); if (scanScore(scan) >= 4) return { scan, texts: [text] };
    const page = await doc.getPage(1), v = page.getViewport({ scale: 2 }), c = document.createElement('canvas'); c.width = v.width; c.height = v.height; // few numbers in the text: look at the page itself
    await page.render({ canvas: c, viewport: v }).promise; const r = await ocr(c, c.width, c.height, step); return { scan: { ...scan, ...r.scan }, texts: [text, ...r.texts] };
  } finally { await task.destroy(); }
}

async function read(file: File, step: Step): Promise<Read> {
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) return pdf(file, step);
  const img = new Image(), url = URL.createObjectURL(file); img.src = url; // <img> also turns a phone photo the right way up
  try { await img.decode(); return await ocr(img, img.naturalWidth, img.naturalHeight, step); } finally { URL.revokeObjectURL(url); }
}
export const readScan = async (file: File, step: Step) => (await read(file, step)).scan; // Gym → Body → Add a scan
export async function readReport(file: File, step: Step): Promise<Found & { scan: ScanFound }> { // /tools/bmi/
  const { scan, texts } = await read(file, step), t: Found = {}; for (const x of texts) for (const [k, v] of Object.entries(parseReport(x))) (t as Record<string, unknown>)[k] ??= v;
  const f: Found & { scan: ScanFound } = { scan }, age = scan.age ?? t.age, sex = scan.sex ?? t.sex, h = scan.height ?? t.h, w = scan.weight ?? t.w, bmi = scan.bmi ?? t.bmi;
  if (age) f.age = age; if (sex) f.sex = sex; if (w) f.w = w; if (bmi) f.bmi = bmi; if (scan.height || (h && !t.worked)) f.h = h; else if (w && bmi) { f.h = Math.round(Math.sqrt(w / bmi) * 200) / 2; f.worked = true; } return f;
}
