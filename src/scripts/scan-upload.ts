// Gym → Body → "Add a scan": fill the form from photos, screenshots or a PDF of a smart-scale report. Read on the device (src/lib/report-read.ts),
// nothing is uploaded; pictures are never kept and the numbers stay in memory until he presses "Save scan". fit-app.ts redraws the form, so restoreScan() puts them back.
import type { ScanFound, ScanKey } from '../lib/scan-parse';
import { BODY, bodyName } from '../lib/body-fields';
const KEYS = BODY.map((f) => f[0]);
let made = false; // BMI was worked out, not read
let vals: ScanFound = {}, msg = '', tone = '', part = -1, job = 0; // part: 0…1 while reading

export const scanUpload = `<div class="f-up" data-scan-up>
    <p><b>Have a report?</b> Add photos, screenshots or a PDF and the numbers fill in by themselves.</p>
    <div class="f-upb"><button type="button" class="btn ghost sm" data-scan-open="file">⬆ Upload report</button><button type="button" class="btn ghost sm cam" data-scan-open="cam">📷 Take photo</button></div>
    <input type="file" data-scan-in="file" accept="image/*,application/pdf,.pdf" multiple hidden><input type="file" data-scan-in="cam" accept="image/*" capture="environment" hidden>
    <p class="f-upm" data-scan-msg role="status" hidden></p><i class="f-upl" data-scan-bar hidden><u></u></i>
    <p class="f-ups">🔒 Read on this device. The report is never uploaded or saved.</p></div>`;

const box = () => document.querySelector<HTMLElement>('[data-scan-up]');
const form = () => document.querySelector<HTMLFormElement>('form[data-form="scan"]');
function show() {
  const b = box(); if (!b) return; const m = b.querySelector<HTMLElement>('[data-scan-msg]')!, l = b.querySelector<HTMLElement>('[data-scan-bar]')!;
  m.hidden = !msg; m.textContent = msg; m.dataset.s = tone; l.hidden = part < 0; (l.firstElementChild as HTMLElement).style.width = `${Math.round(Math.max(0, part) * 100)}%`; b.classList.toggle('busy', part >= 0);
}
function fill() {
  const f = form(); if (!f) return;
  for (const k of [...KEYS, 'date'] as const) { const v = vals[k], i = f.elements.namedItem(k) as HTMLInputElement | null; if (!i) continue; if (v != null && !(k === 'date' && String(v) > i.max)) { i.value = String(v); i.classList.add('got'); } else if (k !== 'date' && KEYS.some((x) => vals[x] != null)) i.classList.toggle('miss', !i.value && i.required); }
  f.querySelectorAll<HTMLElement>('[data-more]').forEach((l) => { const i = l.querySelector('input')!; if (i.value) l.hidden = false; }); // extra numbers this report has
}
export function clearScan() { job++; made = false; vals = {}; msg = tone = ''; part = -1; }
export function restoreScan() { // after every redraw
  if (!box()) return clearScan(); // locked: forget everything
  if (msg || part >= 0) { box()!.closest('details')!.open = true; fill(); show(); }
}

async function take(files: File[]) {
  files = files.filter((f) => f.type.startsWith('image/') || f.type === 'application/pdf' || /\.pdf$/i.test(f.name)).slice(0, 8);
  const before = { ...vals }; if (made) delete before.bmi; clearScan(); const me = job; form()?.querySelectorAll('.got, .miss').forEach((i) => i.classList.remove('got', 'miss'));
  const say = (t: string, s = '', p = -1) => { if (me !== job) return; msg = t; tone = s; part = p; show(); };
  if (!files.length) return say('Please choose a photo or a PDF.', 'bad');
  say('Getting the reader ready…', '', 0.03); let failed = 0, all: ScanFound = {};
  try {
    const { readScan } = await import('../lib/report-read');
    for (const [n, f] of files.entries()) {
      const of = files.length > 1 ? ` ${n + 1} of ${files.length}` : '';
      try { if (f.size > 25e6) throw new Error('too big'); all = { ...(await readScan(f, (t, p) => say(`${t}${of}…`, '', (n + 0.05 + (p ?? 0) * 0.95) / files.length))), ...all }; } catch (e) { failed++; console.warn('[scan] file', e); }
      if (me !== job) return;
    }
  } catch (e) { failed = files.length; console.warn('[scan]', e); }
  if (me !== job) return;
  // a second screenshot of the same report adds to the first; a different report replaces it, so two scans never mix
  const other = (all.date && before.date && all.date !== before.date) || KEYS.some((k) => all[k] != null && before[k] != null && all[k] !== before[k]); delete before.height; delete before.age; delete before.sex;
  if (KEYS.some((k) => all[k] != null)) { if (!other) all = { ...before, ...all }; else { const f = form(); for (const k of KEYS) { const i = f?.elements.namedItem(k) as HTMLInputElement | null; if (i && before[k] != null) i.value = ''; } const d = f?.elements.namedItem('date') as HTMLInputElement | null; if (d && before.date) d.value = d.max; } }
  const last = Number(form()?.dataset.w), doubt = !!(all.weight && last && (all.weight < last * 0.75 || all.weight > last * 1.33)); if (doubt) { delete all.weight; if (all.bmi == null || all.bmi < 14) delete all.bmi; } // far from the last scan = misread, so leave it empty instead of filling a wrong weight
  const h2 = all.height ? (all.height / 100) ** 2 : Number(form()?.dataset.h2); if (all.weight && all.bmi == null && h2 > 1) { all.bmi = Math.round((all.weight / h2) * 10) / 10; made = true; } // same height as the last scan (data-h2 = height in m, squared)
  const got = KEYS.filter((k) => all[k] != null), miss = (['weight', 'bmi', 'fatPct', 'smm'] as const).filter((k) => all[k] == null);
  if (!got.length) { vals = before; fill(); return say(failed === files.length ? 'Could not read this file. Try a screenshot of the report.' : 'No numbers found. Try a screenshot from the app, or a straight, well-lit photo.', 'bad'); }
  vals = all; fill();
  const off = all.weight && all.fatPct && all.fatMass && Math.abs((all.weight * all.fatPct) / 100 - all.fatMass) > 1;
  say(`Filled ${got.length} numbers${all.date ? ', and the date' : ''}.${miss.length ? ` Not in the report or not readable: ${miss.map(bodyName).join(', ')}.` : ''}${made ? ' BMI was worked out from your height.' : ''}${doubt ? ' The weight looked wrong, so it is left empty: please type it.' : ''}${off ? ' Weight, body fat and fat mass do not match each other, so look at those first.' : ''}${all.date ? '' : ' Set the date of the scan.'} Check the numbers, then press Save scan.`, miss.length || off || !all.date ? 'part' : 'ok');
}

document.addEventListener('click', (e) => { const m = (e.target as HTMLElement).closest?.<HTMLElement>('[data-scan-more]'); if (m) { form()?.querySelectorAll<HTMLElement>('[data-more]').forEach((l) => (l.hidden = false)); m.hidden = true; } });
document.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest?.<HTMLElement>('[data-scan-open]'); if (b) box()?.querySelector<HTMLInputElement>(`[data-scan-in="${b.dataset.scanOpen}"]`)?.click(); });
document.addEventListener('change', (e) => { const i = e.target as HTMLInputElement; if (!i.matches?.('[data-scan-in]')) return; const files = [...(i.files ?? [])]; i.value = ''; if (files.length) take(files); });
document.addEventListener('input', (e) => { const i = e.target as HTMLInputElement; if (i.closest?.('form[data-form="scan"]') && i.name) { i.classList.remove('got', 'miss'); const k = i.name as ScanKey; if (msg && KEYS.includes(k)) { if (i.value) vals[k] = Number(i.value); else delete vals[k]; } } });
const ready = (e: ClipboardEvent | DragEvent) => { const b = box(); return !!b && b.offsetParent !== null && !!(e instanceof DragEvent ? e.dataTransfer?.types.includes('Files') : e.clipboardData?.files.length); };
document.addEventListener('dragover', (e) => { if (ready(e)) e.preventDefault(); });
document.addEventListener('drop', (e) => { if (ready(e)) { e.preventDefault(); take([...e.dataTransfer!.files]); } });
document.addEventListener('paste', (e) => { if (ready(e)) { e.preventDefault(); take([...e.clipboardData!.files]); } });
