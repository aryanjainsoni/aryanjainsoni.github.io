// Reads a report photo or PDF ON THE DEVICE: nothing is uploaded. Both readers load only when someone picks a file.
// Photos: Tesseract (files in public/vendor/ocr, about 7 MB, kept by the browser). PDFs: pdf.js text first, picture of the page if it is a scan.
import { parseReport, score, type Found } from './report-parse';
import { mergeScans, parseScan, scanScore, type ScanFound } from './scan-parse';
type Kind<T> = { parse(text: string): T; score(f: T): number; full: number; enough: number; merge?(list: T[]): { best: T; sure: boolean } }; // full = stop looking, enough = a PDF's own text is good enough
const BMI: Kind<Found> = { parse: parseReport, score, full: 6, enough: 4 }, SCAN: Kind<ScanFound> = { parse: parseScan, score: scanScore, full: 11, enough: 3, merge: mergeScans };
type Step = (text: string, part?: number) => void;
const DIR = '/vendor/ocr';

// even out shadows and make the text dark on white; turn = quarter turns for a sideways photo
// fine = bigger letters, and dark and light areas are handled separately (a dark header above light cards)
function clean(src: CanvasImageSource, w: number, h: number, turn = 0, fine = 0) {
  const k = fine ? Math.min(Math.max(fine / Math.min(w, h), Math.min(1, 2400 / Math.max(w, h))), Math.sqrt(5e6 / (w * h))) : Math.min(2400 / Math.max(w, h), Math.max(1, 1700 / Math.max(w, h))), W = Math.round(w * k), H = Math.round(h * k), side = turn % 2;
  const c = document.createElement('canvas'); c.width = side ? H : W; c.height = side ? W : H; const g = c.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.translate(c.width / 2, c.height / 2); g.rotate((turn * Math.PI) / 2); g.drawImage(src, -W / 2, -H / 2, W, H); g.setTransform(1, 0, 0, 1, 0, 0);
  const s = document.createElement('canvas'); s.width = Math.max(1, c.width >> 5); s.height = Math.max(1, c.height >> 5); s.getContext('2d')!.drawImage(c, 0, 0, s.width, s.height);
  const b = document.createElement('canvas'); b.width = c.width; b.height = c.height; const bg = b.getContext('2d', { willReadFrequently: true })!; bg.imageSmoothingQuality = 'high'; bg.drawImage(s, 0, 0, b.width, b.height);
  const p = g.getImageData(0, 0, c.width, c.height), q = bg.getImageData(0, 0, c.width, c.height).data, d = p.data, lum = (a: Uint8ClampedArray, i: number) => a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11;
  let sum = 0; for (let i = 0; i < q.length; i += 4) sum += lum(q, i); const dark = sum / (q.length / 4) < 105;
  for (let i = 0; i < d.length; i += 4) { let v = lum(d, i), u = lum(q, i); if (fine ? u < 105 : dark) { v = 255 - v; u = 255 - u; } v = Math.min(255, (v / Math.max(40, u)) * 235); d[i] = d[i + 1] = d[i + 2] = v; }
  g.putImageData(p, 0, 0); return c;
}

async function ocr<T extends object>(src: CanvasImageSource, w: number, h: number, step: Step, { parse, score, full, merge }: Kind<T>, best = {} as T): Promise<T> {
  step('Getting the reader ready');
  const { createWorker, OEM, PSM } = await import('tesseract.js');
  let on = false, pass = [0, 1]; const worker = await createWorker('eng', OEM.LSTM_ONLY, { workerPath: `${DIR}/worker.min.js`, corePath: `${DIR}/tesseract-core-simd-lstm.wasm.js`, langPath: DIR, workerBlobURL: false, logger: (m: { status: string; progress: number }) => { if (on && m.status === 'recognizing text') step('Reading your report', (pass[0] + m.progress) / pass[1]); } });
  try {
    on = true;
    if (merge) { // a body scan: read it up to five ways and let the readings vote
      const seen: T[] = [], ways: [number, string, number][] = [[0, PSM.SINGLE_BLOCK, 0], [0, PSM.SINGLE_BLOCK, 1080], [0, PSM.AUTO, 1080], [0, PSM.AUTO, 0], [0, PSM.SINGLE_BLOCK, 760]]; let out = { best, sure: false };
      const look = async ([turn, psm, fine]: [number, string, number], n: number, all: number) => { pass = [n, all]; await worker.setParameters({ tessedit_pageseg_mode: psm as never }); const f = parse((await worker.recognize(clean(src, w, h, turn, fine))).data.text); if (score(f)) seen.push(f); if (seen.length) out = merge(seen); };
      for (const [n, way] of ways.entries()) { await look(way, n, ways.length); if (out.sure || (n === 1 && score(out.best) < 2)) break; }
      if (score(out.best) < 2) for (const turn of [1, 3, 2]) { await look([turn, PSM.SINGLE_BLOCK, 0], turn, 4); if (score(out.best) > 2) { await look([turn, PSM.SINGLE_BLOCK, 1080], 3, 4); break; } }
      return { ...best, ...out.best };
    }
    const tries: [number, string][] = [[0, PSM.SINGLE_BLOCK], [0, PSM.AUTO], [1, PSM.SINGLE_BLOCK], [3, PSM.SINGLE_BLOCK], [2, PSM.SINGLE_BLOCK]];
    for (const [turn, psm] of tries) {
      if (turn && score(best) > 1) break; // readable already: no need to try it sideways
      await worker.setParameters({ tessedit_pageseg_mode: psm as never });
      const f = parse((await worker.recognize(clean(src, w, h, turn))).data.text);
      best = score(f) > score(best) ? { ...best, ...f } : { ...f, ...best };
      if (score(best) >= full) break;
    }
    return best;
  } finally { await worker.terminate(); }
}

async function pdf<T extends object>(file: File, step: Step, kind: Kind<T>): Promise<T> {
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
    const f = kind.parse(rows.join('\n')); if (kind.score(f) >= kind.enough) return f;
    const page = await doc.getPage(1), v = page.getViewport({ scale: 2 }), c = document.createElement('canvas'); c.width = v.width; c.height = v.height; // a scanned PDF
    await page.render({ canvas: c, viewport: v }).promise; return await ocr(c, c.width, c.height, step, kind, f);
  } finally { await task.destroy(); }
}

async function read<T extends object>(file: File, step: Step, kind: Kind<T>): Promise<T> {
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) return pdf(file, step, kind);
  const img = new Image(), url = URL.createObjectURL(file); img.src = url; // <img> also turns a phone photo the right way up
  try { await img.decode(); return await ocr(img, img.naturalWidth, img.naturalHeight, step, kind); } finally { URL.revokeObjectURL(url); }
}
export const readReport = (file: File, step: Step) => read(file, step, BMI); // /tools/bmi/
export const readScan = (file: File, step: Step) => read(file, step, SCAN); // Gym → Body → Add a scan
