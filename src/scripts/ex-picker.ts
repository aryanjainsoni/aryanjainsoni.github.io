// Shared EXERCISE PICKER (used by Sādhana → Gym "My extras"). Two steps in one sheet: pick a muscle (real photo tiles)
// → pick exercises from the 873-exercise library (public/data/exercises.json, free-exercise-db, public domain).
// pickExercises(chosen) resolves with the final list of { i, n, m } the user ticked for ONE muscle, or null if cancelled.
export type LibX = { i: string; n: string; m: string; s: string[]; e: string; l: string; c: string; k: number; h: string[] };
export type Picked = { i: string; n: string; m: string };

export const IMG = (i: string, n = 0) => `https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/${encodeURIComponent(i)}/${n}.jpg`;
export const MUSCLES: [string, string, string][] = [
  ['chest', 'Chest', 'Barbell_Bench_Press_-_Medium_Grip'], ['lats', 'Lats (back width)', 'Wide-Grip_Lat_Pulldown'], ['middle back', 'Middle back', 'Seated_Cable_Rows'],
  ['lower back', 'Lower back', 'Hyperextensions_Back_Extensions'], ['traps', 'Traps', 'Barbell_Shrug'], ['shoulders', 'Shoulders', 'Side_Lateral_Raise'],
  ['biceps', 'Biceps', 'Barbell_Curl'], ['triceps', 'Triceps', 'Triceps_Pushdown_-_Rope_Attachment'], ['forearms', 'Forearms', 'Palms-Up_Barbell_Wrist_Curl_Over_A_Bench'],
  ['neck', 'Neck', 'Lying_Face_Down_Plate_Neck_Resistance'], ['abdominals', 'Abs & core', 'Hanging_Leg_Raise'], ['quadriceps', 'Quads (front thigh)', 'Barbell_Squat'],
  ['hamstrings', 'Hamstrings', 'Lying_Leg_Curls'], ['glutes', 'Glutes', 'Barbell_Hip_Thrust'], ['calves', 'Calves', 'Standing_Calf_Raises'],
  ['adductors', 'Inner thigh', 'Adductor'], ['abductors', 'Outer thigh', 'Thigh_Abductor'],
];
export const MNAME: Record<string, string> = Object.fromEntries(MUSCLES.map(([k, n]) => [k, n]));
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
export const thumb = (i: string, cls = '') => `<span class="xp-img ${cls}"><img src="${IMG(i, 0)}" alt="" loading="lazy" decoding="async" /><img src="${IMG(i, 1)}" alt="" loading="lazy" decoding="async" /></span>`;

let lib: LibX[] | null = null;
export async function loadLib() { if (!lib) lib = await (await fetch('/data/exercises.json')).json(); return lib!; }

export async function pickExercises(chosen: Picked[], muscle?: string): Promise<Picked[] | null> {
  const L = await loadLib();
  const dlg = document.createElement('dialog'); dlg.className = 'xp-dlg';
  document.body.append(dlg);
  let m = muscle || '', q = '', sel = new Map(chosen.map((x) => [x.i, x]));
  return new Promise((resolve) => {
    const finish = (v: Picked[] | null) => { dlg.close(); dlg.remove(); resolve(v); };
    const draw = () => {
      if (!m) {
        dlg.innerHTML = `<div class="xp-h"><div><p class="ylabel">Add a muscle group</p><h2>Which muscle?</h2></div><button type="button" class="sd-x" data-x aria-label="Close">×</button></div>
          <div class="xp-mus">${MUSCLES.map(([k, n, ph]) => `<button type="button" data-m="${k}">${thumb(ph)}<span><b>${n}</b><small>${L.filter((x) => x.m === k && x.c !== 'stretching').length} exercises</small></span></button>`).join('')}</div>`;
        return;
      }
      const list = L.filter((x) => x.m === m && x.c !== 'stretching' && (!q || x.n.toLowerCase().includes(q)));
      dlg.innerHTML = `<div class="xp-h"><div><p class="ylabel"><button type="button" class="xp-back" data-back>← Muscles</button></p><h2>${esc(MNAME[m] || m)}</h2></div><button type="button" class="sd-x" data-x aria-label="Close">×</button></div>
        <input class="xp-q" type="search" placeholder="Search ${list.length} exercises…" value="${esc(q)}" data-q aria-label="Search exercises" />
        <div class="xp-grid">${list.map((x) => `<button type="button" class="xp-c${sel.has(x.i) ? ' on' : ''}" data-i="${esc(x.i)}">${thumb(x.i)}<b>${esc(x.n)}</b><small>${esc(x.e === 'bodyweight' ? 'No equipment' : x.e)}</small><i>${sel.has(x.i) ? '✓' : '+'}</i></button>`).join('')}</div>
        <div class="xp-f"><span class="fine">${[...sel.values()].filter((x) => x.m === m).length} chosen</span><button type="button" class="ybtn primary" data-done>Done</button></div>`;
    };
    dlg.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      if (t === dlg || t.closest('[data-x]')) return finish(null);
      const mb = t.closest<HTMLElement>('[data-m]'); if (mb) { m = mb.dataset.m!; q = ''; return draw(); }
      if (t.closest('[data-back]')) { m = ''; return draw(); }
      const c = t.closest<HTMLElement>('[data-i]'); if (c) { const x = L.find((y) => y.i === c.dataset.i)!; if (sel.has(x.i)) sel.delete(x.i); else sel.set(x.i, { i: x.i, n: x.n, m: x.m }); return draw(); }
      if (t.closest('[data-done]')) finish([...sel.values()]);
    });
    dlg.addEventListener('input', (e) => { const t = e.target as HTMLInputElement; if (t.dataset.q !== undefined) { q = t.value.trim().toLowerCase(); const pos = t.selectionStart; draw(); const n = dlg.querySelector<HTMLInputElement>('[data-q]')!; n.focus(); n.setSelectionRange(pos, pos); } });
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); finish(null); });
    draw(); dlg.showModal();
  });
}
