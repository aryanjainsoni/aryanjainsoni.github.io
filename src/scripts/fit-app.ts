// /gym/ — Today · Plan · Diet · Body tabs. Everything personal stays in THIS browser, ENCRYPTED (src/lib/vault.ts
// -> localStorage "fit:vault"), unlocked by passcode, fingerprint or recovery key. Decrypted data lives only in
// memory (`mem`). The owner can turn the lock off per device (then data is plain in "fit:plain").
import * as F from '../lib/fit';
import type { Scan, Goal, DayLog, GoalType, Macros, Targets } from '../lib/fit';
import { meals, micros } from '../data/meals';
import { foods, foodById, type Food } from '../data/foods';
import * as V from '../lib/vault';
import type { AnyVault, VaultV2, KeySlot, OwnerKey } from '../lib/vault';
import { repo } from '../data/dailyLog';
import * as PR from '../lib/prefs';
import { WEEK, SUNDAY, type Ex } from '../data/workout';
import * as S from '../lib/smart';
import { scanUpload, restoreScan, clearScan } from './scan-upload';
import { BODY, HEALTHY_BMI, MAIN, trendOf, trendWord, type Trend } from '../lib/body-fields';
import type { ScanKey } from '../lib/scan-parse';
import '../styles/fit.css'; // also needed when Settings loads this on other pages

// ---------------- store ----------------
const K = { scans: 'fit:scans', goal: 'fit:goal', week: 'fit:dietweek', log: (d: string) => `fit:log:${d}` };
const VAULT = 'fit:vault', PLAIN = 'fit:plain', GUARD = 'fit:guard'; // guard = wrong-attempt counter + log (no secrets)
let mem: Record<string, unknown> | null = null;   // decrypted data, only in memory (null = locked)
let dk: Uint8Array | null = null;                 // data key, only in memory while unlocked
let chain: Promise<void> = Promise.resolve();
const vault = (): AnyVault | null => { try { return JSON.parse(localStorage.getItem(VAULT) || 'null'); } catch { return null; } };
const v2 = () => { const v = vault(); return v && v.v === 2 ? v : null; };
const lockOff = () => localStorage.getItem(PLAIN) != null;
const saveVault = (v: VaultV2) => localStorage.setItem(VAULT, JSON.stringify(v));
const persist = () => {
  if (!mem) return;
  const text = JSON.stringify(mem);
  queueMicrotask(() => dispatchEvent(new Event('ascent:data-changed'))); // → sync.ts uploads it
  if (lockOff()) return void localStorage.setItem(PLAIN, text);
  const k = dk; if (!k || !v2()) return;
  chain = chain.then(async () => { const data = await V.sealData(k, text); const cur = v2(); if (cur) saveVault({ ...cur, data }); }).catch(() => {});
};
const load = <T,>(k: string, d: T): T => ((mem?.[k] as T) ?? d);
const set = (k: string, v: unknown) => { if (!mem) return; if (v === undefined) delete mem[k]; else mem[k] = v; persist(); };
const put = (k: string, v: unknown) => { set(k, v); render(); };
// loose plaintext fit:* keys from before the lock existed -> moved into the vault on setup
const plainKeys = () => Object.keys(localStorage).filter((k) => k.startsWith('fit:') && k !== VAULT && k !== PLAIN && k !== GUARD);
if (lockOff()) { try { mem = JSON.parse(localStorage.getItem(PLAIN)!); } catch { mem = {}; } }

const scans = (): Scan[] => load<Scan[]>(K.scans, []).filter((s) => s && s.date && s.weight).sort((a, b) => a.date.localeCompare(b.date));
// step target comes from Settings → My targets (one number for the whole site)
const goal = (): Goal | null => { const g = load<Goal | null>(K.goal, null); return g ? { ...g, stepGoal: PR.prefs().steps } : null; };
const logOf = (d: string): DayLog | undefined => load<DayLog | undefined>(K.log(d), undefined);
const saveLog = (d: string, patch: Partial<DayLog>) => {
  const cur = { ...(logOf(d) ?? { date: d }), ...patch };
  for (const k of Object.keys(cur) as (keyof DayLog)[]) if (cur[k] === undefined || (typeof cur[k] === 'number' && Number.isNaN(cur[k]))) delete cur[k];
  put(K.log(d), cur);
};
type Week = Record<string, Record<string, string>>; // '0'..'6' (Mon..Sun) -> slot -> option id
const week = (): Week => load<Week>(K.week, {});

const journalSteps = new Map<string, number>(
  (() => { try { return JSON.parse(document.getElementById('steps-data')!.textContent || '{}').days.map((x: { d: string; n: number }) => [x.d, x.n]); } catch { return []; } })(),
);

// ---------------- helpers ----------------
const $ = (s: string, r: ParentNode = document) => r.querySelector(s) as HTMLElement | null;
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const n0 = (v: number) => Math.round(v).toLocaleString('en-IN');
const n1 = (v: number) => (Math.round(v * 10) / 10).toLocaleString('en-IN', { maximumFractionDigits: 1 });
const num = (v: FormDataEntryValue | null | undefined) => { const x = parseFloat(String(v ?? '')); return Number.isFinite(x) ? x : undefined; };
// weight in the unit chosen in Settings (stored in kg always)
const wv = (kg: number) => n1(PR.wOut(kg)), WU = () => ' ' + PR.wUnit();
const fmtD = (k: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) => new Date(k + 'T00:00:00Z').toLocaleDateString('en-IN', { timeZone: 'UTC', ...o });
const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const TODAY = F.todayKey();
let view = TODAY;      // Today tab date
let dietDate = TODAY; // Diet tab shows one DATE; its weekday picks the weekly template
const wdOf = (d: string) => String(F.weekdayIdx(d));
let editingGoal = false;

const full = () => scans().filter((s) => s.fatPct && s.smm); // goals and calories need body fat and skeletal muscle; a simpler report still shows in Body
const scanOn = (d: string) => { const all = full(); return [...all].reverse().find((s) => s.date <= d) ?? all[0]; };
const kgOn = (d: string) => {
  for (let i = 0; i <= 7; i++) { const w = logOf(F.addDays(d, -i))?.weight; if (w) return w; }
  return scanOn(d)?.weight ?? 65;
};
const optionOf = (ref: string) => { const [slot, id] = ref.split(':'); return meals.find((s) => s.id === slot)?.options.find((o) => o.id === id); };
// custom foods ("Ate something else?")
type Item = { id: string; q: number; u?: 'g' };
const myFoods = (): Food[] => load<Food[]>('fit:foods', []);          // your own foods (private, in the vault)
const allFoods = (): Food[] => [...myFoods(), ...foods];
const getFood = (id: string) => foodById.get(id) ?? myFoods().find((f) => f.id === id);
const itemMacros = (it: Item): Macros => {
  const f = getFood(it.id); if (!f) return { kcal: 0, p: 0, c: 0, f: 0, fib: 0 };
  const m = it.u === 'g' && f.g ? it.q / f.g : it.q;
  return { kcal: f.kcal * m, p: f.p * m, c: f.c * m, f: f.f * m, fib: f.fib * m };
};
const qtyLabel = (f: Food, q: number, g?: boolean) => (g ? `${n1(q)} g ${f.name}` : `${n1(q)} × ${f.name}${['piece', 'roti'].includes(f.unit) ? '' : ` · ${f.unit}`}`);
const itemLabel = (it: Item) => { const f = getFood(it.id); return f ? qtyLabel(f, it.q, it.u === 'g') : `${n1(it.q)} × (deleted food)`; };
const otherOf = (d: string, slot: string): Item[] => logOf(d)?.other?.[slot] ?? [];
const refMacros = (d: string, ref: string): (Macros & { name: string }) | undefined => {
  const [slot, id] = ref.split(':');
  if (id === 'other') { const its = otherOf(d, slot); if (!its.length) return undefined; return { ...F.sumMacros(its.map(itemMacros)), name: its.map((i) => getFood(i.id)?.name ?? '?').join(' + ') }; }
  return optionOf(ref);
};
const eatenOn = (d: string) => F.eaten(logOf(d), (ref) => refMacros(d, ref));
const refOf = (d: string, slot: string) => (logOf(d)?.meals ?? []).find((m) => m.startsWith(slot + ':'));
const dayPlan = (d: string): Record<string, string> => logOf(d)?.plan ?? week()[wdOf(d)] ?? {};
const planOpt = (d: string, slot: string) => { const s = meals.find((x) => x.id === slot)!; const id = dayPlan(d)[slot]; return s.options.find((o) => o.id === id) ?? s.options[0]; };
function tickMeal(d: string, slot: string, on: boolean) {
  const rest = (logOf(d)?.meals ?? []).filter((m) => !m.startsWith(slot + ':'));
  const ref = otherOf(d, slot).length ? `${slot}:other` : `${slot}:${planOpt(d, slot).id}`;
  saveLog(d, { meals: on ? [...rest, ref] : rest, plan: { ...dayPlan(d) } });
}
function setOther(d: string, slot: string, items: Item[]) {
  const log = logOf(d), other = { ...(log?.other ?? {}) };
  if (items.length) other[slot] = items; else delete other[slot];
  const rest = (log?.meals ?? []).filter((m) => !m.startsWith(slot + ':'));
  saveLog(d, { other: Object.keys(other).length ? other : undefined, meals: items.length ? [...rest, `${slot}:other`] : rest, plan: { ...dayPlan(d) } });
}
const fmt12 = (hhmm: string) => PR.fmtTime(hhmm); // 12h or 24h — Settings → Units → Clock
const stepsOn = (d: string) => logOf(d)?.steps ?? journalSteps.get(d);

function tdeeAdj(d: string) {
  const g = goal(); if (!g) return 0;
  const pts = [];
  for (let i = 21; i >= 1; i--) {
    const k = F.addDays(d, -i), log = logOf(k), food = eatenOn(k), s = scanOn(k); if (!s) continue;
    const kg = kgOn(k), act = F.burn({ steps: stepsOn(k) ?? g.stepGoal, cardioMin: log?.cardioMin ?? g.cardioMin, workoutMin: log?.workoutMin ?? g.workoutMin, kmh: g.cardioKmh, grade: g.cardioGrade }, kg);
    pts.push({ date: k, weight: log?.weight, balance: food ? food.kcal - F.tdeeOf(F.bmrOf({ ...s, weight: kg, fatMass: undefined }), act.total) : undefined });
  }
  return F.adaptiveTdee(pts).adj;
}

function plan(d: string) {
  const g = goal(), s = scanOn(d); if (!g || !s) return null;
  const kg = kgOn(d), adjT = tdeeAdj(d), raw = F.baseTargets(g, s, kg, adjT);
  // phase engine (habit ×0.75 · main ≤ ×1.2 · diet break = maintenance) + the Sunday coach's accepted changes
  const ph = S.phaseAt(g, d), active = d >= g.start && d < F.addDays(g.start, g.days);
  const phaseAdj = ph && active ? Math.round((ph.mult - 1) * (raw.kcal - raw.tdee)) : 0;
  const C = ph?.key === 'break' || !active ? { kcal: 0, steps: 0 } : coachAdj();
  const bk = Math.max(raw.bmr, raw.kcal + phaseAdj + C.kcal), base: Targets = { ...raw, ...F.macrosFor(bk, kg, g.type), kcal: bk, steps: raw.steps + C.steps };
  const L = F.ledger({ today: d, goal: g, kg, base, logFor: logOf, stepsFor: (k) => journalSteps.get(k), eatenFor: eatenOn });
  const carb = active ? S.carbShift(isTrain(d), WEEK.length) : 0; // gym-day carbs: same weekly kcal, more on lifting days
  const kcal0 = Math.max(base.bmr, base.kcal + L.adj.kcal);
  const pr = PR.prefs(), m = F.macrosFor(kcal0, kg, g.type);
  if (pr.protein) m.p = Math.round(pr.protein * kg); // Settings → My targets → Protein g/kg (0 = auto from the goal)
  m.p += L.adj.protein; m.c = Math.max(0, (kcal0 - m.p * 4 - m.f * 9) / 4 + carb / 4);
  const kcal = Math.max(base.bmr, kcal0 + carb);
  const t: Targets = { ...base, ...m, kcal, water: pr.water, steps: base.steps + L.adj.steps, cardioMin: base.cardioMin + L.adj.cardio, burn: base.burn + L.adj.burnKcal };
  return { g, s, kg, base, t, L, adjT, ph, phaseAdj, carb, C };
}

// ---------------- tiny UI pieces ----------------
const ring = (v: number | undefined, target: number, label: string, unit = '') => {
  const p = v ? Math.min(v / target, 1) : 0, R = 34, C = 2 * Math.PI * R, over = v != null && v > target * 1.05;
  return `<div class="f-ring"><div class="rv"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="${R}" class="t"/><circle cx="40" cy="40" r="${R}" class="b${over ? ' over' : ''}" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - p)}"/></svg>
    <div class="in"><b>${v != null ? n0(v) : '—'}</b><span>/ ${n0(target)}${unit}</span></div></div><p>${label}</p>
    <em>${v == null ? 'not logged' : v >= target * 0.98 ? (over ? `${n0(v - target)}${unit} over` : 'done ✓') : `${n0(target - v)}${unit} left`}</em></div>`;
};
const bar = (label: string, v: number, t: number, unit = 'g', more = false) =>
  `<div class="f-bar"><div class="h"><span>${label}</span><span><b>${n0(v)}</b> / ${n0(t)}${unit}</span></div><div class="tr"><span class="${v > t * 1.08 && !more ? 'over' : v >= t * 0.92 ? 'ok' : ''}" style="width:${Math.min(100, (v / Math.max(t, 1)) * 100)}%"></span></div></div>`;
const locked = (title: string, line: string, cta = true) => `<div class="card f-lock"><span class="f-lk" aria-hidden="true">✦</span><p class="label">Start here</p><h2>${title}</h2><p class="lead">${line}</p>
  ${cta ? `<div class="f-row"><button class="btn primary" data-act="go-body">Add first scan</button><label class="btn ghost f-file">Import backup<input type="file" data-act="import" hidden></label></div>` : ''}
  <p class="fine">Encrypted on this device — it isn't on the public site.</p></div>`;
const NOTE = `<p class="f-note">Estimates from published formulas, not medical advice. Check with a doctor or dietitian before big changes.</p>`;

// mini line chart (no text inside the SVG, so it scales cleanly). With `judge`, every step of the line and its dot turns
// green (progress) or red (worse), and a remark under the title says it in words: overall, and since the last scan.
function spark(pts: { x: string; y: number }[], planPts: { x: string; y: number }[] = [], unit = '', label = '', judge?: (a: number, b: number) => Trend, fmt = n1) {
  const all = [...pts, ...planPts]; if (!all.length) return '';
  const xs = all.map((p) => Date.parse(p.x)), ys = all.map((p) => p.y);
  let x0 = Math.min(...xs), x1 = Math.max(...xs); if (x1 === x0) x1 = x0 + 864e5;
  let y0 = Math.min(...ys), y1 = Math.max(...ys); const pad = (y1 - y0) * 0.15 || 1; y0 -= pad; y1 += pad;
  const W = 600, H = 170, X = (x: string) => ((Date.parse(x) - x0) / (x1 - x0)) * (W - 20) + 10, Y = (y: number) => H - 10 - ((y - y0) / (y1 - y0)) * (H - 20);
  const path = (p: typeof pts) => p.map((q, i) => `${i ? 'L' : 'M'}${X(q.x).toFixed(1)},${Y(q.y).toFixed(1)}`).join('');
  const last = pts[pts.length - 1], step = pts.map((p, i) => (judge && i ? judge(pts[i - 1].y, p.y) : '')), diff = (a: number, b: number) => `${b > a ? '↑' : '↓'} ${fmt(Math.abs(b - a))}${unit}`;
  let remark = '';
  if (judge && pts.length > 1) {
    const a = pts[0], z = pts[pts.length - 2], same = fmt(a.y) === fmt(last.y), all = judge(a.y, last.y), lastSame = fmt(z.y) === fmt(last.y);
    remark = `<div class="rm"><span class="pill ${all}">${same ? '=' : last.y > a.y ? '↑' : '↓'} ${trendWord(all, same)}</span><span>${same ? '' : fmt(Math.abs(last.y - a.y)) + unit + ' '}since ${fmtD(a.x, { month: 'short', year: '2-digit' })}</span>${pts.length > 2 ? `<span class="ls">Last scan: <b class="${step[step.length - 1]}">${lastSame ? 'no change' : diff(z.y, last.y)}</b></span>` : ''}</div>`;
  }
  return `<div class="f-spark${judge ? ' jd' : ''}"><div class="h"><span class="label">${label}</span>${last ? `<b>${fmt(last.y)}${unit}</b>` : ''}</div>${remark}
    <div class="plot"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      ${planPts.length ? `<path d="${path(planPts)}" class="pl"/>` : ''}
      ${pts.length > 1 ? (judge ? pts.slice(1).map((p, i) => `<path d="${path([pts[i], p])}" class="ln ${step[i + 1]}"/>`).join('') : `<path d="${path(pts)}" class="ln"/>`) : ''}
    </svg>
    <div class="dots">${pts.map((p, i) => { const l = (X(p.x) / W) * 100, t = (Y(p.y) / H) * 100; // hover / tap a dot → its value pops up above it
      return `<i tabindex="0" role="img" class="${l < 18 ? 'tl' : l > 82 ? 'tr' : ''}${t < 30 ? ' tb' : ''} ${step[i]}" style="left:${l}%;top:${t}%" aria-label="${label} ${fmtD(p.x)}: ${fmt(p.y)}${unit}"><span class="tip"><b>${fmt(p.y)}${unit}</b> ${label ? label.toLowerCase() : ''}<em>${fmtD(p.x)}${judge && i && fmt(p.y) !== fmt(pts[i - 1].y) ? ` · ${diff(pts[i - 1].y, p.y)}` : ''}</em></span></i>`; }).join('')}</div></div>
    <div class="ax"><span>${fmtD(new Date(x0).toISOString().slice(0, 10), { month: 'short', year: '2-digit' })}</span>${planPts.length ? '<span class="lg"><i class="a"></i>actual <i class="p"></i>plan</span>' : ''}<span>${fmtD(new Date(x1).toISOString().slice(0, 10), { month: 'short', year: '2-digit' })}</span></div></div>`;
}

// ---------------- TODAY ----------------
function renderToday(root: HTMLElement) {
  if (!full().length) return (root.innerHTML = locked('Today’s targets', 'Add a body scan with body fat and skeletal muscle and set a goal — then this page tells you exactly what to eat, walk and burn today, and rebalances when a day goes off-plan.'));
  const P = plan(view);
  if (!P) return (root.innerHTML = `<div class="card f-lock"><p class="label">One step left</p><h2>Set your goal first.</h2><p class="lead">Targets come from your goal. It takes a minute.</p><button class="btn primary" data-act="go-plan">Set goal →</button></div>`);
  const { g, t, L, base } = P, log = logOf(view) ?? { date: view }, food = eatenOn(view), steps = stepsOn(view);
  const actBurn = F.burn({ steps: steps ?? 0, cardioMin: log.cardioMin ?? 0, workoutMin: log.workoutMin ?? 0, kmh: g.cardioKmh, grade: g.cardioGrade }, P.kg).total;
  const dayN = F.diffDays(g.start, view) + 1, phase = P.ph?.name ?? '';
  const fromJournal = log.steps == null && journalSteps.has(view);
  const status = Math.abs(L.net) <= 50 ? `<b>On track.</b> The last 7 days match the plan.` :
    L.net > 0 ? `<b>${n0(L.net)} kcal over plan</b> in the last 7 days → spread over the next ${L.spread} days.` :
    `<b>${n0(-L.net)} kcal under plan</b> → eat a little more for ${L.spread} days to protect muscle.`;
  const chips = [
    L.adj.cardio && `+${L.adj.cardio} min incline`, L.adj.steps && `+${n0(L.adj.steps)} steps`,
    L.adj.kcal && `${L.adj.kcal > 0 ? '+' : '−'}${n0(Math.abs(L.adj.kcal))} kcal food`, L.adj.protein && `+${L.adj.protein} g protein`,
  ].filter(Boolean);

  root.innerHTML = `
  <div class="f-dayhead">
    <div><p class="label">${view === TODAY ? 'Today' : fmtD(view, { weekday: 'long' })} · ${dayN >= 1 && dayN <= g.days ? `day ${dayN} of ${g.days} · ${phase}` : dayN < 1 ? 'goal starts ' + fmtD(g.start) : 'goal finished'}</p>
      <h2>${fmtD(view, { weekday: 'short', day: 'numeric', month: 'long' })}</h2></div>
    <div class="f-row"><button class="f-nav" data-act="day" data-d="-1" aria-label="Previous day">‹</button><input type="date" class="f-date" data-act="pick" value="${view}" max="${TODAY}"><button class="f-nav" data-act="day" data-d="1" aria-label="Next day" ${view >= TODAY ? 'disabled' : ''}>›</button></div>
  </div>
  ${view === TODAY ? weighCard(log.weight) : ''}
  ${calcCard(view)}
  <div class="f-rings">
    ${ring(food?.kcal, t.kcal, 'Calories eaten', '')}${ring(food?.p, t.p, 'Protein', ' g')}${ring(steps, t.steps, 'Steps')}${ring(actBurn || undefined, t.burn, 'Activity burn', '')}
  </div>
  ${view === TODAY && [0, 6].includes(F.weekdayIdx(TODAY)) ? coachCard(true) : ''}
  ${liftCard(view)}
  <div class="f-two">
    <div class="card f-ledger">
      <p class="label">Adaptive balance</p>
      <p class="f-status">${status}</p>
      ${chips.length ? `<div class="f-chips">${chips.map((c) => `<span>${c}</span>`).join('')}</div><p class="fine">Already included in today’s targets.${L.forgiven ? ` ${n0(L.forgiven)} kcal forgiven — no guilt spiral.` : ''}</p>` : `<p class="fine">Nothing to make up. Keep going.</p>`}
      ${L.days.length ? `<details class="f-why"><summary>Last 7 days vs plan</summary><table><thead><tr><th>Day</th><th>Food</th><th>Burn</th><th>Net</th></tr></thead><tbody>
        ${L.days.map((d) => `<tr><td>${fmtD(d.date, { weekday: 'short', day: 'numeric' })}</td><td>${d.intake == null ? '—' : sign(d.dIntake)}</td><td>${sign(d.dBurn)}</td><td class="${d.net > 50 ? 'up' : d.net < -50 ? 'dn' : ''}">${sign(d.net)}</td></tr>`).join('')}
      </tbody></table><p class="fine">Net = extra food − extra burn vs the base plan. Unlogged days aren’t guessed.</p></details>` : ''}
    </div>
    <div class="card f-targets">
      <p class="label">Today’s plan</p>
      <ul>
        <li><span>Eat</span><b>${n0(t.kcal)} kcal</b></li>
        <li><span>Protein · Carbs · Fat</span><b>${n0(t.p)} · ${n0(t.c)} · ${n0(t.f)} g</b></li>
        ${P.carb ? `<li><span>${P.carb > 0 ? 'Lifting day' : 'Rest day'} carbs</span><b>${P.carb > 0 ? '+' : '−'}${n0(Math.abs(P.carb) / 4)} g</b></li>` : ''}
        <li><span>Fibre · Water</span><b>${n0(t.fib)} g · ${t.water} L</b></li>
        <li><span>Steps</span><b>${n0(t.steps)}</b></li>
        <li><span>Strength</span><b>${g.workoutMin} min</b></li>
        <li><span>Incline walk</span><b>${t.cardioMin} min · ${g.cardioKmh} km/h · ${g.cardioGrade}%</b></li>
      </ul>
      <p class="fine">Maintenance ≈ ${n0(base.tdee)} kcal · goal balance ${base.balance > 0 ? '+' : ''}${n0(base.balance)} kcal/day${P.adjT ? ` · auto-calibrated ${P.adjT > 0 ? '+' : ''}${P.adjT}` : ''}${P.ph && P.ph.key !== 'main' ? ` · ${P.ph.name}: ${P.ph.key === 'break' ? 'maintenance' : `${P.phaseAdj > 0 ? '+' : '−'}${n0(Math.abs(P.phaseAdj))} kcal`}` : ''}${P.C.kcal || P.C.steps ? ' · coach change on' : ''}</p>
    </div>
  </div>
  <form class="card f-log" data-form="log">
    <div class="f-loghead"><div><p class="label">Check-in</p><h3>What actually happened</h3></div><span class="fine">Saves as you type</span></div>
    <p class="f-sub">Meals from ${WD[F.weekdayIdx(view)]}’s diet plan</p>
    <div class="f-meals">${meals.map((s) => { const ref = refOf(view, s.id), m = ref ? refMacros(view, ref) : undefined, o = planOpt(view, s.id), used = m ?? o;
      return `<label class="f-meal${ref ? ' on' : ''}"><input type="checkbox" name="meal" data-slot="${s.id}" ${ref ? 'checked' : ''}><span class="ck" aria-hidden="true"></span><span class="mn"><i>${s.name} · ${fmt12(s.time)}${ref?.endsWith(':other') ? ' · other' : ''}</i>${esc(used.name)}</span><span class="mk">${n0(used.kcal)} kcal · ${n0(used.p)} g P</span></label>`; }).join('')}</div>
    <p class="fine">Ate something different? Use <button type="button" class="f-link" data-act="go-diet">“Ate something else?”</button> on the Diet tab — macros are calculated for you.</p>
    <p class="f-sub">Anything else (quick kcal entry)</p>
    <div class="f-grid4">${inp('extraKcal', 'kcal', log.extraKcal)}${inp('extraP', 'protein g', log.extraP)}${inp('extraC', 'carbs g', log.extraC)}${inp('extraF', 'fat g', log.extraF)}</div>
    <p class="f-sub">Movement & recovery</p>
    <div class="f-grid4">
      ${inp('steps', fromJournal ? 'steps · from journal' : 'steps', log.steps ?? journalSteps.get(view), '1')}
      ${inp('cardioMin', 'incline walk min', log.cardioMin)}${inp('workoutMin', 'strength min', log.workoutMin)}
      ${inp('water', 'water L', log.water, '0.25')}${inp('sleep', 'sleep h', log.sleep, '0.5')}${inp('weight', `morning weight ${PR.wUnit()}`, log.weight != null ? Math.round(PR.wOut(log.weight) * 100) / 100 : undefined, '0.05')}
    </div>
    <p class="fine">Tip: weigh yourself most mornings (after the loo, before food). After ~2 weeks the system learns your real maintenance calories.</p>
  </form>${NOTE}`;
}

// Morning weigh-in: the reminder lives here, plus progress toward calibrating real maintenance calories
function weighCard(w?: number) {
  let wi = 0, fd = 0; const dots: string[] = [];
  for (let i = F.CALIB.window - 1; i >= 0; i--) { const k = F.addDays(TODAY, -i); if (logOf(k)?.weight) wi++; if (eatenOn(k)) fd++; }
  for (let i = 6; i >= 0; i--) { const k = F.addDays(TODAY, -i); dots.push(`<i class="${logOf(k)?.weight ? 'on' : ''}" title="${fmtD(k, { weekday: 'short', day: 'numeric' })}"></i>`); }
  const adj = tdeeAdj(TODAY), ready = wi >= F.CALIB.weighIns && fd >= F.CALIB.foodDays;
  const prev = [1, 2, 3, 4, 5, 6, 7].map((i) => logOf(F.addDays(TODAY, -i))?.weight).filter(Boolean) as number[];
  const avg = prev.length ? prev.reduce((a, b) => a + b, 0) / prev.length : 0;
  const calib = ready ? `<p class="f-cal ok">✓ Calibrated from your real weight trend${adj ? ` · maintenance ${adj > 0 ? '+' : ''}${adj} kcal vs formula` : ' · formula matches you'}</p>`
    : `<div class="f-cal"><div class="h"><span>Learning your real maintenance</span><span>${Math.min(wi, F.CALIB.weighIns)}/${F.CALIB.weighIns} weigh-ins · ${Math.min(fd, F.CALIB.foodDays)}/${F.CALIB.foodDays} food days</span></div>
       <div class="tr"><span style="width:${(Math.min(wi / F.CALIB.weighIns, fd / F.CALIB.foodDays, 1)) * 100}%"></span></div></div>`;
  return `<form class="card f-weigh${w ? ' done' : ''}" data-form="weigh" autocomplete="off">
    <div class="wl">
      <p class="label">Morning weigh-in · ${PR.fmtTime(PR.prefs().weighTime)}</p>
      ${w ? `<h3>Weighed <em>✓</em> <span class="pv">${wv(w)}${WU()}</span></h3><p class="fine">${avg ? `<span class="pv">${w - avg >= 0 ? '+' : '−'}${wv(Math.abs(w - avg))}${WU()}</span> vs your 7-day average — daily swings of ±${PR.wUnit() === 'lb' ? '2 lb' : '1 kg'} are just water.` : 'Same time tomorrow.'}</p>`
        : `<h3>Step on the scale <em>before breakfast.</em></h3><p class="fine">After the loo, before food or water — same time every day.</p>`}
      <div class="f-dots" aria-label="Weigh-ins in the last 7 days">${dots.join('')}<span>last 7 days</span></div>
    </div>
    <div class="wr">${w ? '' : `<label class="f-in"><input type="number" inputmode="decimal" step="0.05" min="20" max="550" name="weight" placeholder="${PR.wUnit()}"><span>today’s weight</span></label><button class="btn primary sm" type="submit">Save</button>`}</div>
    ${calib}
  </form>`;
}
const sign = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${n0(Math.abs(v))}`;
const inp = (name: string, label: string, v?: number, step = '1') => `<label class="f-in"><input type="number" inputmode="decimal" min="0" step="${step}" name="${name}" value="${v ?? ''}" placeholder="—"><span>${label}</span></label>`;


// ---------------- CALORIE CALCULATOR (live: meals in, body + workout out) ----------------
function energy(d: string) {
  const P = plan(d); if (!P) return null;
  const { g, t, kg } = P, log = logOf(d) ?? { date: d }, food = eatenOn(d), steps = stepsOn(d);
  const planned = { steps: t.steps, cardioMin: t.cardioMin, workoutMin: g.workoutMin, kmh: g.cardioKmh, grade: g.cardioGrade };
  const actual = { ...planned, steps: steps ?? planned.steps, cardioMin: log.cardioMin ?? planned.cardioMin, workoutMin: log.workoutMin ?? planned.workoutMin };
  const a = F.burn(actual, kg), pl = F.burn(planned, kg);
  const rest = P.base.bmr * F.BASE, eatK = food?.kcal ?? 0, tef = eatK * F.TEF;
  const extra = a.total - pl.total;                    // did more (+) or less (−) than planned today
  const canEat = Math.max(P.base.bmr, t.kcal + extra); // today's food target reacts to today's workout
  return { P, log, food, steps, a, pl, rest, tef, eatK, out: rest + a.total + tef, extra, canEat, remaining: canEat - eatK,
    logged: { steps: steps != null, cardio: log.cardioMin != null, workout: log.workoutMin != null } };
}
function calcCard(d: string, compact = false) {
  const E = energy(d); if (!E) return '';
  const { P, a, rest, tef, eatK, out, canEat, remaining, logged, extra } = E;
  const ex = F.incline(P.kg, P.g.cardioKmh, P.g.cardioGrade), per1k = F.stepsKcal(1000, P.kg);
  const ticked = (E.log.meals ?? []).length;
  const unticked = meals.filter((s) => !refOf(d, s.id)).reduce((acc, s) => acc + planOpt(d, s.id).kcal, 0);
  const msg = remaining > 80
    ? `<b>You can still eat ~${n0(remaining)} kcal</b> today${unticked ? ` — your remaining planned meals add up to ${n0(unticked)} kcal${unticked > remaining + 150 ? ', so go lighter on one of them' : ''}` : ''}.`
    : remaining < -80
      ? `<b>${n0(-remaining)} kcal over.</b> Walk it off: +${Math.ceil(-remaining / ex.net)} min incline (${P.g.cardioKmh} km/h · ${P.g.cardioGrade}%) or +${n0(Math.ceil(-remaining / per1k) * 1000)} steps — or let the 7-day balance spread it.`
      : `<b>Right on target ✓</b> Food matches today’s burn and goal.`;
  const part = (label: string, v: number, isPlanned: boolean) => `<span class="${isPlanned ? 'pl' : ''}"><i>${label}${isPlanned ? ' · planned' : ''}</i><b>${n0(v)}</b></span>`;
  return `<div class="card f-calc${compact ? ' compact' : ''}">
    <div class="f-loghead"><div><p class="label">Calorie calculator · live</p><h3>${n0(eatK)} <em>in</em> · ${n0(out)} <em>out</em></h3></div>
      <span class="f-net ${eatK - out > 0 ? 'up' : 'dn'}">${eatK - out > 0 ? '+' : '−'}${n0(Math.abs(eatK - out))} kcal net</span></div>
    <div class="f-bar big"><div class="h"><span>Eaten · ${ticked} meal${ticked === 1 ? '' : 's'} ticked</span><span><b>${n0(eatK)}</b> / ${n0(canEat)} kcal${Math.abs(extra) > 20 ? ` <em class="${extra > 0 ? 'dn' : 'up'}">(${extra > 0 ? '+' : '−'}${n0(Math.abs(extra))} from workout)</em>` : ''}</span></div>
      <div class="tr"><span class="${eatK > canEat * 1.04 ? 'over' : eatK >= canEat * 0.96 ? 'ok' : ''}" style="width:${Math.min(100, (eatK / canEat) * 100)}%"></span></div></div>
    <div class="f-parts">${part('Body at rest + daily life', rest, false)}${part('Steps', a.steps, !logged.steps)}${part('Strength', a.workout, !logged.workout)}${part('Incline walk', a.cardio, !logged.cardio)}${part('Digestion', tef, false)}</div>
    <p class="f-msg">${msg}</p>
    ${compact ? '' : '<p class="fine">Tick meals on the Diet tab and log minutes below — this updates instantly. Activity you haven’t logged yet counts as planned.</p>'}
  </div>`;
}

// ---------------- MEAL CHECKLIST + DIET STREAK ----------------
function onTarget(d: string) {
  const food = eatenOn(d); if (!food) return null;
  const P = plan(d);
  if (!P) return (logOf(d)?.meals ?? []).length >= 6;
  const E = energy(d)!, goalKcal = Math.max(P.base.bmr, P.base.kcal + E.extra); // base plan (not the rebalanced one) + that day's extra workout
  return Math.abs(food.kcal - goalKcal) / goalKcal <= 0.1 && food.p >= P.base.p * 0.9;
}
function dietStreak() {
  let cur = 0, best = 0, run = 0; const dots: string[] = [];
  const todayOk = onTarget(TODAY);
  for (let i = 60; i >= 1; i--) { const ok = onTarget(F.addDays(TODAY, -i)); run = ok ? run + 1 : 0; best = Math.max(best, run); }
  cur = run + (todayOk ? 1 : 0); best = Math.max(best, cur);
  for (let i = 13; i >= 0; i--) { const k = F.addDays(TODAY, -i), ok = onTarget(k); dots.push(`<i class="${ok ? 'on' : ok === false ? 'part' : ''}" title="${fmtD(k, { weekday: 'short', day: 'numeric' })} · ${ok ? 'on target' : ok === false ? 'logged, off target' : 'not logged'}"></i>`); }
  return { cur, best, dots: dots.join('') };
}
function checklistCard(d = TODAY) {
  const ticked = meals.filter((s) => refOf(d, s.id)).length, food = eatenOn(d), E = energy(d), st = dietStreak();
  return `<div class="card f-checklist">
    <div class="f-loghead"><div><p class="label">${d === TODAY ? 'Today’s checklist' : 'Checklist · ' + fmtD(d, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</p><h3><b class="big">${ticked}</b> / ${meals.length} meals</h3></div>
      <div class="f-streak"><b>🔥 ${st.cur}</b><span>day streak · best ${st.best}</span></div></div>
    <div class="f-bar"><div class="tr"><span class="${ticked === meals.length ? 'ok' : ''}" style="width:${(ticked / meals.length) * 100}%"></span></div></div>
    <div class="f-cl-meta"><span>${food ? `${n0(food.kcal)}${E ? ` / ${n0(E.canEat)}` : ''} kcal · P ${n0(food.p)}${E ? ` / ${n0(E.P.t.p)}` : ''} g` : 'Tick each meal as you eat it.'}</span>
      <span class="f-dots">${st.dots}<em>14 days</em></span></div>
    <p class="fine">A day counts for the streak when calories land within ±10% of target and protein hits 90%+.</p></div>`;
}

// ---------------- SMART GYM (workout log · recovery · coach · volume) — logic in src/lib/smart.ts ----------------
const WKEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'rest'];
const EX = new Map<string, Ex>(WEEK.flatMap((w) => w.lifts.map((x) => [x.id, x] as [string, Ex])));
const liftDayOf = (d: string) => logOf(d)?.liftDay ?? WKEYS[F.weekdayIdx(d)];
const dayDef = (d: string) => WEEK.find((w) => w.key === liftDayOf(d));
const isTrain = (d: string) => !!dayDef(d);
const setsDone = (d: string) => Object.values(logOf(d)?.lift ?? {}).reduce((a, s) => a + s.filter((x) => x.r).length, 0);
const coachAdj = () => { const c = load<{ kcal?: number; steps?: number }>('fit:coach', {}); return { kcal: c.kcal ?? 0, steps: c.steps ?? 0 }; };
const avgOf = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : undefined);
const restSec = (s: string) => { const n = parseFloat(s) || 60; return /min/.test(s) ? n * 60 : n; };
/** score of a session: best e1RM when weighted, else best reps / seconds */
const scoreOf = (sets: S.SetLog[] = []) => Math.max(0, ...sets.filter((x) => x.r).map((x) => (x.kg ? S.e1rm(x.kg, x.r!) : x.r!)));
function lastOf(id: string, d: string) {
  for (let i = 1; i <= 120; i++) { const k = F.addDays(d, -i), s = logOf(k)?.lift?.[id]; if (s?.some((x) => x.r)) return { date: k, sets: s }; }
}
const bestBefore = (id: string, d: string) => { let b = 0; for (let i = 1; i <= 180; i++) b = Math.max(b, scoreOf(logOf(F.addDays(d, -i))?.lift?.[id])); return b; };
const isPR = (id: string, d: string) => { const now = scoreOf(logOf(d)?.lift?.[id]), b = bestBefore(id, d); return b > 0 && now > b; };
const sleepAvg = (d: string, n = 7) => avgOf(Array.from({ length: n }, (_, i) => logOf(F.addDays(d, -i))?.sleep).filter((x): x is number => x != null));
function recOf(d: string) {
  const g = goal(), l = logOf(d), sl7 = Array.from({ length: 7 }, (_, i) => logOf(F.addDays(d, -i))?.sleep).filter((x) => x != null).length;
  return S.recovery({ sleep: l?.sleep, sleep7: sl7 >= 3 ? sleepAvg(d) : undefined, sore: l?.sore, setsYesterday: setsDone(F.addDays(d, -1)), deloadWeek: g ? S.deloadWeek(g, d) : false });
}
const openEx = new Set<string>();
function exHead(d: string, x: Ex, light: boolean) {
  const reps = S.parseReps(x.reps), cur = (logOf(d)?.lift?.[x.id] ?? []).filter((s) => s.r).length, want = light ? Math.min(2, +x.sets || 3) : +x.sets || 3;
  return `<span class="xn"><b>${esc(x.name)}</b><i>${esc(x.muscle)} · ${light ? `${want} (light)` : x.sets} × ${esc(x.reps)}</i></span>
    <span class="xs">${isPR(x.id, d) ? '<em class="pr">🏆 PR</em>' : ''}<em class="${cur >= want ? 'ok' : ''}">${cur}/${want}</em></span>`;
}
function liftCard(d: string) {
  const def = dayDef(d), R = recOf(d), g = goal(), dl = g ? S.deloadWeek(g, d) : false, light = R.mode === 'light';
  const opts = [...WEEK.map((w) => [w.key, `${w.day.slice(0, 3)} · ${w.focus}`]), ['rest', 'Rest day']];
  const sel = `<label class="f-in f-lsel"><select data-act="lift-day" aria-label="Which workout">${opts.map(([k, t]) => `<option value="${k}" ${liftDayOf(d) === k ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const total = def ? def.lifts.reduce((a, x) => a + (light ? Math.min(2, +x.sets || 3) : +x.sets || 3), 0) : 0, done = setsDone(d);
  const mode = { heavy: 'Push hard today', normal: 'Normal session', light: 'Go light today' }[R.mode];
  const sore = `<label class="f-in f-sore"><select name="sore">${['', 1, 2, 3, 4, 5].map((v) => `<option value="${v}" ${logOf(d)?.sore === v ? 'selected' : ''}>${v === '' ? '—' : v + ['', ' fresh', ' ok', ' bit sore', ' sore', ' very sore'][v as number]}</option>`).join('')}</select><span>soreness</span></label>`;
  const rec = `<div class="f-rec ${R.mode}"><span class="sc" title="Recovery score: sleep + soreness + yesterday’s load">${R.score}</span>
    <p><b>${mode}${dl ? ' · deload week' : ''}</b>${R.why.length ? ` — ${esc(R.why.join(' · '))}` : ''}<br><span class="fine">${light ? '2 sets per lift, ~10% lighter, stop 3 reps before failure.' : R.mode === 'heavy' ? 'Sleep and recovery are good — chase the targets below.' : 'Hit the targets, leave 1–2 reps in the tank.'}</span></p>${sore}</div>`;
  if (!def) return `<form class="card f-lift" data-form="lift"><div class="f-loghead"><div><p class="label">Workout</p><h3>Rest day <em>— muscle grows today</em></h3></div>${sel}</div>${rec}
    <ul class="f-restl">${SUNDAY.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></form>`;
  return `<form class="card f-lift" data-form="lift" autocomplete="off">
    <div class="f-loghead"><div><p class="label">Workout · ${esc(def.focus)}</p><h3><b data-lift-done>${done}</b> / ${total} sets <em>done</em></h3></div>${sel}</div>
    ${rec}
    <div class="f-exs">${def.lifts.map((x) => {
      const reps = S.parseReps(x.reps), last = lastOf(x.id, d), h = S.suggest(x.name, reps, last?.sets), cur = logOf(d)?.lift?.[x.id] ?? [];
      const want = light ? Math.min(2, +x.sets || 3) : +x.sets || 3, n = Math.max(want, cur.length), unit = reps.kind === 'time' ? 's' : 'reps';
      const kgHint = h.kg ? (light ? Math.round((h.kg * 0.9) / 0.5) * 0.5 : h.kg) : undefined;
      return `<details class="f-ex" data-ex="${x.id}" ${openEx.has(x.id) ? 'open' : ''}><summary>${exHead(d, x, light)}</summary>
        <p class="f-hint ${h.up}">${h.up === 'kg' ? '⬆ ' : h.up === 'rep' ? '↗ ' : ''}${esc(h.text)}${light && h.kg ? ` Light day: ~${kgHint} kg.` : ''}${last ? ` <span class="fine">(${fmtD(last.date, { weekday: 'short', day: 'numeric', month: 'short' })})</span>` : ''}</p>
        <div class="f-sets">${Array.from({ length: n }, (_, i) => { const s = cur[i] ?? {};
          return `<div class="f-set"><i>${i + 1}</i><label><input type="number" inputmode="decimal" step="0.5" min="0" name="kg|${x.id}|${i}" value="${s.kg ?? ''}" placeholder="${kgHint ?? (reps.kind === 'reps' ? 'kg' : '+kg')}"><span>kg</span></label><b>×</b><label><input type="number" inputmode="numeric" step="1" min="0" name="r|${x.id}|${i}" value="${s.r ?? ''}" placeholder="${h.r || x.reps}"><span>${unit}</span></label></div>`; }).join('')}</div>
        <div class="f-row f-exa"><button type="button" class="btn ghost sm" data-act="set-add" data-id="${x.id}">+ set</button><button type="button" class="btn ghost sm" data-act="rest" data-s="${restSec(x.rest)}">⏱ Rest ${esc(x.rest)}</button><span class="fine">${esc(x.cue)}</span></div>
      </details>`; }).join('')}</div>
    <p class="fine">Type kg × reps as you go — it saves instantly. Hit the top of the rep range on every set → the weight goes up next time.</p>
  </form>`;
}
function saveSet(d: string, name: string, raw: string) {
  const [f, id, si] = name.split('|'), i = +si, v = num(raw), l = logOf(d) ?? { date: d };
  const lift = { ...(l.lift ?? {}) }, sets = [...(lift[id] ?? [])].map((s) => ({ ...s }));
  while (sets.length <= i) sets.push({});
  if (v == null) delete sets[i][f as 'kg' | 'r']; else sets[i][f as 'kg' | 'r'] = v;
  lift[id] = sets; set(K.log(d), { ...l, lift });
  // update in place (no re-render, so the cursor stays where it is)
  const box = document.querySelector(`.f-ex[data-ex="${id}"]`) as HTMLElement | null, x = EX.get(id);
  if (box && x) box.querySelector('summary')!.innerHTML = exHead(d, x, recOf(d).mode === 'light');
  const c = document.querySelector('[data-lift-done]'); if (c) c.textContent = String(setsDone(d));
}
let timer = 0;
function restTimer(sec: number) {
  clearInterval(timer); let el = document.querySelector('.f-timer') as HTMLElement | null;
  if (!el) { el = document.createElement('div'); el.className = 'f-timer'; el.setAttribute('role', 'status'); document.body.append(el); }
  const end = Date.now() + sec * 1000, box = el;
  const tick = () => { const s = Math.max(0, Math.round((end - Date.now()) / 1000));
    box.innerHTML = s ? `<b>${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</b><span>rest</span><button type="button" aria-label="Stop timer">✕</button>` : `<b>Go!</b><span>next set</span><button type="button" aria-label="Close">✕</button>`;
    if (!s) { clearInterval(timer); navigator.vibrate?.([200, 100, 200]); setTimeout(() => box.remove(), 4000); } };
  el.onclick = () => { clearInterval(timer); box.remove(); };
  tick(); timer = window.setInterval(tick, 500);
}

// weekly coach (the 7 days ending the most recent Sunday)
function coachWeek() {
  const g = goal(), s = g && s0(g); if (!g || !s) return null;
  const end = F.addDays(TODAY, -((F.weekdayIdx(TODAY) + 1) % 7)), days = Array.from({ length: 7 }, (_, i) => F.addDays(end, i - 6));
  if (end < F.addDays(g.start, 6)) return null;
  const ws = (ds: string[]) => { const w = ds.map((k) => logOf(k)?.weight).filter((x): x is number => !!x); return w.length >= 3 ? avgOf(w) : undefined; };
  const P = plan(end), ph = S.phaseAt(g, end), stepT = P?.base.steps ?? g.stepGoal, pT = P?.base.p ?? 0;
  const food = days.map(eatenOn);
  const c = S.coach({
    type: g.type, expectKg: ((g.targetWeight - s.weight) / g.days) * 7 * (ph?.mult ?? 1),
    avgNow: ws(days), avgPrev: ws(days.map((k) => F.addDays(k, -7))),
    logDays: food.filter(Boolean).length, stepsPct: days.reduce((a, k) => a + Math.min(1, (stepsOn(k) ?? 0) / stepT), 0) / 7,
    proteinDays: food.filter((f) => f && f.p >= pT * 0.9).length, sleepAvg: sleepAvg(end),
    sessions: days.filter((k) => setsDone(k) >= 6).length, planned: days.filter(isTrain).length,
    prs: days.reduce((a, k) => a + Object.keys(logOf(k)?.lift ?? {}).filter((id) => isPR(id, k)).length, 0), isBreak: ph?.key === 'break',
  });
  return { ...c, end, done: load<string>('fit:coachSeen', '') === end };
}
function coachCard(compact = false) {
  const c = coachWeek(); if (!c) return compact ? '' : `<div class="card f-coach"><p class="label">Sunday coach</p><h3>First review after your first full week.</h3><p class="fine">Every Sunday it reads your weight trend, steps, protein, sleep and workouts — and suggests at most one small change.</p></div>`;
  if (compact && c.done) return '';
  const cur = coachAdj();
  return `<div class="card f-coach ${c.tone}"><p class="label">Sunday coach · week to ${fmtD(c.end, { weekday: 'short', day: 'numeric', month: 'short' })}</p><h3>${esc(c.title)}</h3>
    <ul>${c.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
    ${c.done ? `<p class="fine">✓ Reviewed.${cur.kcal || cur.steps ? ` Active coach changes: ${cur.kcal ? `${cur.kcal > 0 ? '+' : '−'}${Math.abs(cur.kcal)} kcal` : ''}${cur.kcal && cur.steps ? ' · ' : ''}${cur.steps ? `+${n0(cur.steps)} steps` : ''} a day. <button type="button" class="f-link" data-act="coach-reset">Reset</button>` : ''}</p>`
      : `<div class="f-row">${c.kcal || c.steps ? `<button type="button" class="btn primary sm" data-act="coach-apply" data-k="${c.kcal}" data-s="${c.steps}" data-w="${c.end}">Apply change</button><button type="button" class="btn ghost sm" data-act="coach-ok" data-w="${c.end}">Keep as is</button>` : `<button type="button" class="btn ghost sm" data-act="coach-ok" data-w="${c.end}">Got it</button>`}</div>`}
  </div>`;
}
// weekly sets per muscle group: done (last 7 days) vs the plan
function volumeCard() {
  const done = new Map<S.Group, number>(), planned = new Map<S.Group, number>();
  WEEK.forEach((w) => w.lifts.forEach((x) => { const gr = S.groupOf(x.muscle, x.name); planned.set(gr, (planned.get(gr) ?? 0) + (+x.sets || 3)); }));
  let any = 0;
  for (let i = 0; i < 7; i++) Object.entries(logOf(F.addDays(TODAY, -i))?.lift ?? {}).forEach(([id, s]) => { const x = EX.get(id); if (!x) return; const n = s.filter((q) => q.r).length; any += n; const gr = S.groupOf(x.muscle, x.name); done.set(gr, (done.get(gr) ?? 0) + n); });
  const V = new Set<S.Group>(['Back', 'Side delts']);
  const max = Math.max(24, ...planned.values()) + 2;
  return `<div class="card f-vol"><div class="f-loghead"><div><p class="label">Weekly volume · last 7 days</p><h3>${any} hard sets</h3></div><span class="fine">${S.VOLUME.lo}–${S.VOLUME.hi} sets / muscle / week grows muscle</span></div>
    <div class="f-vbars">${S.GROUPS.filter((gr) => planned.has(gr)).map((gr) => { const v = done.get(gr) ?? 0, p = planned.get(gr)!;
      return `<div class="f-vrow${V.has(gr) ? ' v' : ''}"><span>${gr}${V.has(gr) ? ' <em>V</em>' : ''}</span><div class="tr"><i class="band" style="left:${(S.VOLUME.lo / max) * 100}%;width:${((S.VOLUME.hi - S.VOLUME.lo) / max) * 100}%"></i><i class="pl" style="left:${Math.min(p, max) / max * 100}%"></i><b class="${v >= S.VOLUME.lo ? 'ok' : ''}" style="width:${Math.min(v, max) / max * 100}%"></b></div><span class="n">${v}<i>/${p}</i></span></div>`; }).join('')}</div>
    <p class="fine">Bar = sets you logged · tick = your plan · shaded = the growth zone. <em>V</em> = the V-shape muscles (wide back, side delts).</p></div>`;
}
function sleepCard() {
  const days = Array.from({ length: 14 }, (_, i) => F.addDays(TODAY, i - 13)), a = sleepAvg(TODAY);
  return `<div class="card f-sleep"><div class="f-loghead"><div><p class="label">Sleep · 14 nights</p><h3>${a != null ? `${n1(a)} h <em>7-night average</em>` : 'Log sleep in the check-in'}</h3></div><span class="fine">Goal 7.5 h+</span></div>
    <div class="f-sbars">${days.map((k) => { const h = logOf(k)?.sleep; return `<i class="${h == null ? 'no' : h >= 7 ? 'ok' : h < 6 ? 'low' : ''}" style="height:${h ? Math.min(100, (h / 10) * 100) : 6}%" title="${fmtD(k, { weekday: 'short', day: 'numeric' })} · ${h ?? '—'} h"></i>`; }).join('')}<span class="goal" style="bottom:75%"></span></div>
    <p class="fine">Short sleep lowers the recovery score, so the workout card says “go light”. Under 7 h for a week also slows fat loss.</p></div>`;
}

// ---------------- PLAN ----------------
function renderPlan(root: HTMLElement) {
  const all = full();
  if (!all.length) return (root.innerHTML = locked('Your 90-day plan', 'Goals are built from your latest body scan — realistic, safe, and split into 30-day phases.'));
  const s = all[all.length - 1], g = goal();
  if (!g || editingGoal) return renderGoalForm(root, s, g);
  const m = F.goalMath(g, s0(g)), issues = F.validateGoal(g, s0(g)), end = F.addDays(g.start, g.days);
  const first = s0(g);
  const lerp = (a: number, b: number, f: number) => a + (b - a) * f;
  const checkins = Array.from({ length: Math.floor(g.days / 14) }, (_, i) => F.addDays(g.start, (i + 1) * 14));
  const planPts = (fn: (f: number) => number) => [0, 1].map((f) => ({ x: F.addDays(g.start, f * g.days), y: fn(f) }));
  const weightActual = [...all.filter((x) => x.date >= F.addDays(g.start, -45)).map((x) => ({ x: x.date, y: x.weight }))];
  const P = plan(TODAY), ex = P ? F.incline(P.kg, g.cardioKmh, g.cardioGrade) : null;
  root.innerHTML = `
  <div class="card f-goal">
    <div class="f-loghead"><div><p class="label">${({ recomp: 'Recomposition', cut: 'Fat loss', bulk: 'Lean bulk' } as Record<GoalType, string>)[g.type]} · ${g.days} days</p>
      <h2>${fmtD(g.start, { day: 'numeric', month: 'short' })} → ${fmtD(end, { day: 'numeric', month: 'short', year: 'numeric' })}</h2></div>
      <button class="btn ghost sm" data-act="edit-goal">Edit goal</button></div>
    <div class="f-delta">
      ${delta('Weight', PR.wOut(first.weight), PR.wOut(g.targetWeight), WU())}${delta('Body fat', first.fatPct, g.targetFatPct, '%')}${delta('Fat mass', PR.wOut(F.fatMassOf(first)), PR.wOut(m.fatT), WU())}${delta('Muscle (SMM)', PR.wOut(first.smm), PR.wOut(g.targetSmm), WU())}
    </div>
    <ul class="f-issues">${issues.map((i) => `<li class="${i.level}">${esc(i.msg)}</li>`).join('')}</ul>
  </div>
  <div class="f-phases">${S.phases(g).map((p) => { const now = TODAY >= p.from && TODAY <= p.to, f = (F.diffDays(g.start, p.to) + 1) / g.days;
    return `<div class="card f-phase ${p.key}${now ? ' cur' : ''}"><p class="label">${esc(p.name)}${now ? ' · now' : ''}</p><h3>${fmtD(p.from)} – ${fmtD(p.to)}</h3>
      <p class="fine">${p.key === 'break' ? 'Maintenance calories' : `Deficit/surplus ×${+p.mult.toFixed(2)}`} · ${esc(p.note)}</p>
      <ul><li><span>Weight</span><b>${wv(lerp(first.weight, g.targetWeight, f))}${WU()}</b></li><li><span>Body fat</span><b>${n1(lerp(first.fatPct, g.targetFatPct, f))}%</b></li></ul></div>`; }).join('')}</div>
  ${coachCard()}
  <div class="f-two">${volumeCard()}${sleepCard()}</div>
  <div class="f-two">
    <div class="card">${spark(weightActual.map((q) => ({ ...q, y: PR.wOut(q.y) })), planPts((f) => PR.wOut(lerp(first.weight, g.targetWeight, f))), WU(), 'Weight · plan vs actual')}</div>
    <div class="card">${spark(all.filter((x) => x.date >= F.addDays(g.start, -45)).map((x) => ({ x: x.date, y: x.fatPct })), planPts((f) => lerp(first.fatPct, g.targetFatPct, f)), '%', 'Body fat · plan vs actual')}</div>
  </div>
  <div class="card f-check"><p class="label">Scan check-ins · every 2 weeks</p><div class="f-chips">${checkins.map((d) => { const done = all.some((x) => Math.abs(F.diffDays(x.date, d)) <= 3); return `<span class="${done ? 'done' : d < TODAY ? 'miss' : ''}">${done ? '✓ ' : ''}${fmtD(d)}</span>`; }).join('')}</div>
    <p class="fine">Same scale, same time (morning, empty stomach) — so the numbers are comparable.</p></div>
  ${P && ex ? `<details class="card f-how"><summary><span class="label">How it’s calculated</span><span>Your numbers, step by step</span></summary>
    <ol>
      <li><b>Fat-free mass</b> = ${n1(P.kg)} − ${n1((P.kg * P.s.fatPct) / 100)} fat = <b>${n1(P.kg * (1 - P.s.fatPct / 100))} kg</b></li>
      <li><b>BMR</b> (Katch-McArdle) = 370 + 21.6 × FFM = <b>${n0(P.base.bmr)} kcal</b>${P.s.bmr ? ` · scale says ${n0(P.s.bmr)}` : ''}</li>
      <li><b>Steps</b> ≈ 0.5 kcal × ${n1(P.kg)} kg × km (0.75 m stride, treadmill steps not double-counted)</li>
      <li><b>Incline walk</b> (ACSM): VO₂ = 0.1·S + 1.8·S·G + 3.5 = ${n1(ex.vo2)} ml/kg/min → ${n1(ex.net)} kcal/min above rest (${n1(ex.mets)} METs) → ${g.cardioMin} min ≈ <b>${n0(ex.net * g.cardioMin)} kcal</b></li>
      <li><b>Strength</b> ≈ 3.5 MET × ${n1(P.kg)} kg × ${g.workoutMin} min ≈ <b>${n0(F.liftKcal(g.workoutMin, P.kg))} kcal</b></li>
      <li><b>Maintenance</b> = (BMR × 1.1 + activity ${n0(P.base.burn)}) ÷ 0.9 (food digestion ~10%) = <b>${n0(P.base.tdee)} kcal</b>${P.adjT ? ` (includes ${P.adjT > 0 ? '+' : ''}${P.adjT} from your real weight trend)` : ''}</li>
      <li><b>Goal balance</b> = (fat change × 7,700 + lean change × 1,800) ÷ ${g.days} days = <b>${n0(P.base.balance)} kcal/day</b></li>
      <li><b>Macros</b>: protein ${g.type === 'cut' ? 2.2 : g.type === 'recomp' ? 2.0 : 1.8} g/kg · fat ≥ 0.8 g/kg (≥25% kcal) · carbs = the rest · fibre 14 g per 1,000 kcal</li>
      <li><b>Rebalancing</b>: last 7 days vs plan, spread over 3–7 days, capped at ±200 kcal food, +2,000 steps, +10 min walk per day. Older misses are forgiven.</li>
    </ol>
    <p class="fine">Why incline walking: low impact, easy to recover from (doesn’t steal from leg day) and doable daily. Fat loss itself comes from the weekly calorie balance — the walk just makes that balance easier.</p></details>` : ''}
  ${NOTE}`;
}
const s0 = (g: Goal) => { const all = full(); return [...all].reverse().find((x) => x.date <= g.start) ?? all[all.length - 1]; };
const delta = (label: string, a: number, b: number, unit: string) => `<div><p class="label">${label}</p><p class="f-ab"><span>${n1(a)}</span><i>→</i><b>${n1(b)}${unit}</b></p><p class="fine">${b - a >= 0 ? '+' : '−'}${n1(Math.abs(b - a))}${unit}</p></div>`;

function renderGoalForm(root: HTMLElement, s: Scan, g: Goal | null) {
  const type = (g?.type ?? 'recomp') as GoalType;
  const cur = g ?? F.suggestGoal(s, type, F.addDays(TODAY, 1));
  root.innerHTML = `<form class="card f-goalform" data-form="goal">
    <p class="label">${g ? 'Edit goal' : 'Set your goal'}</p><h2>What are the next ${cur.days} days for?</h2>
    <div class="f-types">${([['recomp', 'Recomposition', 'Lose fat, build muscle, weight ~same. Best for an aesthetic V-shape at your level.'], ['cut', 'Fat loss', 'Lean out faster; muscle kept, not built.'], ['bulk', 'Lean bulk', 'Small surplus, more muscle, a little fat.']] as const)
      .map(([v, t, d]) => `<label class="f-type"><input type="radio" name="type" value="${v}" ${cur.type === v ? 'checked' : ''}><span><b>${t}${v === 'recomp' ? ' <em>recommended</em>' : ''}</b><i>${d}</i></span></label>`).join('')}</div>
    <div class="f-grid4">
      <label class="f-in"><input type="date" name="start" value="${cur.start}"><span>start</span></label>
      <label class="f-in"><select name="days">${[30, 60, 90].map((d) => `<option ${cur.days === d ? 'selected' : ''}>${d}</option>`).join('')}</select><span>days</span></label>
      <span></span><button type="button" class="btn ghost sm" data-act="suggest">✦ Suggest realistic targets</button>
    </div>
    <p class="f-sub">Targets — from ${n1(s.weight)} kg · ${n1(s.fatPct)}% · SMM ${n1(s.smm)} kg (scan ${fmtD(s.date)})</p>
    <div class="f-grid4">${inp('targetWeight', 'target weight kg', cur.targetWeight, '0.1')}${inp('targetFatPct', 'target body fat %', cur.targetFatPct, '0.1')}${inp('targetSmm', 'target SMM kg', cur.targetSmm, '0.1')}</div>
    <p class="f-sub">Daily training</p>
    <div class="f-grid4">${inp('stepGoal', 'steps / day', cur.stepGoal, '500')}${inp('workoutMin', 'strength min', cur.workoutMin, '5')}${inp('cardioMin', 'incline walk min', cur.cardioMin, '5')}${inp('cardioKmh', 'speed km/h', cur.cardioKmh, '0.1')}${inp('cardioGrade', 'incline %', cur.cardioGrade, '0.5')}</div>
    <ul class="f-issues" data-issues></ul>
    <div class="f-row"><button class="btn primary" data-act="save-goal">Save goal</button>${g ? '<button type="button" class="btn ghost" data-act="cancel-goal">Cancel</button>' : ''}</div>
  </form>${NOTE}`;
  checkGoal(root);
}
function readGoal(form: HTMLFormElement): Goal {
  const f = new FormData(form);
  return {
    type: (f.get('type') as GoalType) || 'recomp', start: String(f.get('start') || TODAY), days: Number(f.get('days')) || 90,
    targetWeight: num(f.get('targetWeight')) ?? 0, targetFatPct: num(f.get('targetFatPct')) ?? 0, targetSmm: num(f.get('targetSmm')) ?? 0,
    stepGoal: num(f.get('stepGoal')) ?? PR.prefs().steps, workoutMin: num(f.get('workoutMin')) ?? 60, cardioMin: num(f.get('cardioMin')) ?? 30,
    cardioKmh: num(f.get('cardioKmh')) ?? 4, cardioGrade: num(f.get('cardioGrade')) ?? 15,
  };
}
function checkGoal(root: HTMLElement) {
  const form = $('form[data-form="goal"]', root) as HTMLFormElement | null; if (!form) return;
  const g = readGoal(form), s = full().at(-1)!, ul = $('[data-issues]', form)!;
  const issues = g.targetWeight && g.targetFatPct ? F.validateGoal(g, s) : [];
  const m = g.targetWeight ? F.goalMath(g, s) : null;
  ul.innerHTML = issues.map((i) => `<li class="${i.level}">${esc(i.msg)}</li>`).join('') + (m ? `<li class="info">Implies fat ${m.dFat >= 0 ? '+' : ''}${n1(m.dFat)} kg · lean ${m.dLean >= 0 ? '+' : ''}${n1(m.dLean)} kg · ${m.balance >= 0 ? '+' : ''}${n0(m.balance)} kcal/day vs maintenance</li>` : '');
  ($('[data-act="save-goal"]', form) as HTMLButtonElement).disabled = issues.some((i) => i.level === 'error');
}

// ---------------- DIET ----------------
const SAMPLE: Macros = { kcal: 2300, p: 120, c: 300, f: 65, fib: 32 };
function dietTargets(d: string) {
  const P = plan(d <= TODAY ? d : TODAY);
  if (!P) return { t: SAMPLE, sample: true, adjusted: false };
  if (d > TODAY) return { t: P.base as Macros, sample: false, adjusted: false };
  return { t: P.t as Macros, sample: false, adjusted: P.L.adj.kcal !== 0 || P.L.adj.protein !== 0 };
}
// change the plan for a date: past dates keep their own snapshot; today/future also update the weekly template
function setDayPlan(d: string, next: Record<string, string>) {
  if (logOf(d)?.plan || d < TODAY) saveLog(d, { plan: next });
  if (d >= TODAY) { const w = ensureWeek(); w[wdOf(d)] = next; put(K.week, w); }
}
function ensureWeek() {
  const w = week();
  if (Object.keys(w).length === 7) return w;
  const out: Week = {}; let prev: Record<string, string> = {};
  for (let i = 0; i < 7; i++) { const { t } = dietTargets(F.addDays(TODAY, 1)); out[i] = w[i] ?? F.buildDay(meals, t, 7919 * (i + 3), prev); prev = out[i]; }
  set(K.week, out);
  return out;
}

let otherOpen = '', foodMsg = '', newFood: { slot: string; name: string } | null = null;
function newFoodForm(name: string) {
  return `<div class="f-newfood" data-newfood>
    <p class="f-sub">New food · saved to your private list</p>
    <div class="f-grid4">
      <label class="f-in nf-name"><input name="nf-name" value="${esc(name)}" maxlength="60"><span>name</span></label>
      <label class="f-in"><input name="nf-unit" value="serving" maxlength="20"><span>unit (glass, plate, piece…)</span></label>
      <label class="f-in"><input name="nf-kcal" type="number" inputmode="decimal" min="0" step="1" placeholder="—"><span>kcal per unit *</span></label>
      <label class="f-in"><input name="nf-p" type="number" inputmode="decimal" min="0" step="0.1" placeholder="—"><span>protein g</span></label>
      <label class="f-in"><input name="nf-c" type="number" inputmode="decimal" min="0" step="0.1" placeholder="—"><span>carbs g</span></label>
      <label class="f-in"><input name="nf-f" type="number" inputmode="decimal" min="0" step="0.1" placeholder="—"><span>fat g</span></label>
      <label class="f-in"><input name="nf-fib" type="number" inputmode="decimal" min="0" step="0.1" placeholder="—"><span>fibre g</span></label>
      <label class="f-in"><input name="nf-g" type="number" inputmode="decimal" min="0" step="1" placeholder="—"><span>grams per unit</span></label>
    </div>
    <p class="fine">Numbers from the pack label, or search “${esc(name || 'food')} calories per ${'serving'}”. Only kcal is required.</p>
    <div class="f-row"><button type="button" class="btn primary sm" data-act="nf-save">Save & add</button><button type="button" class="f-link" data-act="nf-cancel">Cancel</button></div>
  </div>`;
}
function slotCard(s: (typeof meals)[number], day: Record<string, string>, canLog: boolean) {
  const D = dietDate;
  const o = s.options.find((x) => x.id === day[s.id]) ?? s.options[0];
  const ref = canLog ? refOf(D, s.id) : undefined, its = canLog ? otherOf(D, s.id) : [];
  const usingOther = ref?.endsWith(':other') && its.length, tot = its.length ? F.sumMacros(its.map(itemMacros)) : null;
  const open = canLog && otherOpen === s.id;
  return `<div class="card f-slot${ref ? ' done' : ''}${usingOther ? ' other' : ''}">
    <div class="st"><span class="tm">${fmt12(s.time)}</span><span class="sn">${s.name}</span>
      ${canLog ? `<button type="button" class="f-tick${ref ? ' on' : ''}" data-act="tick" data-slot="${s.id}" aria-pressed="${!!ref}" aria-label="Mark ${s.name} as eaten"><span aria-hidden="true">✓</span>${ref ? 'Eaten' : 'Tick'}</button>` : ''}</div>
    <label class="f-pick"><select data-act="swap" data-slot="${s.id}" aria-label="${s.name} option">${s.options.map((x) => `<option value="${x.id}" ${x.id === o.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
    <p class="pt">${esc(o.portion)}</p>
    <p class="mc"><b>${n0(o.kcal)}</b> kcal <span>P ${n1(o.p)}</span><span>C ${n1(o.c)}</span><span>F ${n1(o.f)}</span><span>Fib ${n1(o.fib)}</span></p>
    ${o.tags?.length ? `<p class="tg">${o.tags.map((x) => `<i>${micros.find((m) => m.tag === x)?.name.replace('Vitamin ', 'Vit ') ?? x}</i>`).join('')}</p>` : ''}
    ${its.length && !open ? `<div class="f-ate"><p class="label">Ate instead</p><p>${its.map((i) => esc(itemLabel(i))).join(' · ')}</p><p class="mc"><b>${n0(tot!.kcal)}</b> kcal <span>P ${n1(tot!.p)}</span><span>C ${n1(tot!.c)}</span><span>F ${n1(tot!.f)}</span><span>Fib ${n1(tot!.fib)}</span></p></div>` : ''}
    ${canLog && !open ? `<button type="button" class="f-link f-else" data-act="other-open" data-slot="${s.id}">${its.length ? 'Edit what I ate' : '+ Ate something else?'}</button>` : ''}
    ${open ? otherBuilder(s.id, its) : ''}
  </div>`;
}
function otherBuilder(slot: string, its: Item[]) {
  const tot = F.sumMacros(its.map(itemMacros));
  return `<div class="f-other" data-slot="${slot}">
    <p class="f-sub">What did you eat instead?</p>
    <div class="f-addrow">
      <label class="f-in grow"><input name="food" placeholder="Type — roti, paneer, strawberry shake…" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" data-food><span>food</span></label>
      <label class="f-in qty"><input type="number" name="qty" value="1" min="0" step="0.5" inputmode="decimal" data-food><span>qty</span></label>
      <label class="f-in unit"><select name="unit" data-food><option value="">unit</option></select><span>unit</span></label>
      <button type="button" class="btn primary sm" data-act="food-add" data-slot="${slot}">Add</button>
    </div>
    <div class="f-sugg" data-sugg role="listbox" aria-label="Suggestions"></div>
    <p class="f-preview" data-preview>${foodMsg ? esc(foodMsg) : 'Start typing — suggestions appear as you type.'}</p>
    ${newFood?.slot === slot ? newFoodForm(newFood.name) : ''}
    ${its.length ? `<ul class="f-items">${its.map((i, n) => { const m = itemMacros(i); return `<li><span>${esc(itemLabel(i))}</span><span>${n0(m.kcal)} kcal · P ${n1(m.p)}</span><button type="button" class="f-x" data-act="food-del" data-slot="${slot}" data-n="${n}" aria-label="Remove">×</button></li>`; }).join('')}</ul>
      <p class="f-tot">Total <b>${n0(tot.kcal)} kcal</b> · P ${n1(tot.p)} · C ${n1(tot.c)} · F ${n1(tot.f)} · Fib ${n1(tot.fib)}</p>` : ''}
    <div class="f-row"><button type="button" class="btn ghost sm" data-act="other-done">${its.length ? 'Done ✓' : 'Cancel'}</button>${its.length ? `<button type="button" class="f-link" data-act="other-clear" data-slot="${slot}">Back to the planned meal</button>` : ''}</div>
  </div>`;
}
// WhatsApp-style suggestions: best matches first (exact > starts with > word starts with > Hindi/other name > contains)
function rankFoods(q: string, n = 6): Food[] {
  const v = q.trim().toLowerCase(); if (!v) return [];
  const score = (f: Food) => {
    const name = f.name.toLowerCase(), words = name.split(/[\s/()+·-]+/), aka = (f.aka ?? '').toLowerCase().split(' ');
    if (name === v) return 100; if (name.startsWith(v)) return 80;
    if (v.split(/\s+/).every((t) => words.some((w) => w.startsWith(t)))) return 60;
    if (aka.some((a) => a && a.startsWith(v))) return 50;
    if (name.includes(v)) return 30; return 0;
  };
  return allFoods().map((f) => [f, score(f) + (f.mine ? 5 : 0)] as const).filter(([, sc]) => sc > 0).sort((a, b) => b[1] - a[1]).slice(0, n).map(([f]) => f);
}
const findFood = (q: string): Food | undefined => { const v = q.trim().toLowerCase(); return allFoods().find((f) => f.name.toLowerCase() === v) ?? rankFoods(q, 1)[0]; };
// live preview while choosing a food (updates the unit list + macros without re-rendering)
function foodPreview(box: HTMLElement) {
  const q = (box.querySelector('[name=food]') as HTMLInputElement).value, list = rankFoods(q);
  const sugg = box.querySelector('[data-sugg]') as HTMLElement | null, exact = list[0] && list[0].name.toLowerCase() === q.trim().toLowerCase();
  if (sugg) sugg.innerHTML = !q.trim() || exact ? '' : list.map((f, i) => `<button type="button" role="option" class="${i === 0 ? 'top' : ''}" data-act="food-pick" data-id="${esc(f.id)}"><b>${esc(f.name)}</b><span>${esc(f.unit)} · ${n0(f.kcal)} kcal${f.mine ? ' · yours' : ''}</span></button>`).join('')
    + (q.trim().length > 1 && !exact ? `<button type="button" class="new" data-act="food-new"><b>＋ New food</b><span>“${esc(q.trim())}”</span></button>` : '');
  const food = exact ? list[0] : undefined;
  const qty = num((box.querySelector('[name=qty]') as HTMLInputElement).value) ?? 0;
  const sel = box.querySelector('[name=unit]') as HTMLSelectElement, out = box.querySelector('[data-preview]') as HTMLElement;
  if (!food) { sel.innerHTML = '<option value="">unit</option>'; sel.dataset.for = ''; out.textContent = q.trim() ? (list.length ? 'Tap a suggestion — or add it as a new food.' : 'Not in the list yet — tap “＋ New food” to add it once and reuse it.') : 'Start typing — suggestions appear as you type.'; return; }
  if (sel.dataset.for !== food.id) { sel.innerHTML = `<option value="">${esc(food.unit)}</option>${food.g ? '<option value="g">grams</option>' : ''}`; sel.dataset.for = food.id; }
  const m = itemMacros({ id: food.id, q: qty, u: sel.value === 'g' ? 'g' : undefined });
  out.innerHTML = `<b>${esc(qtyLabel(food, qty, sel.value === 'g'))}</b> = ${n0(m.kcal)} kcal · P ${n1(m.p)} · C ${n1(m.c)} · F ${n1(m.f)} · Fib ${n1(m.fib)}`;
}


// date-wise history of every logged day (data is stored per date: fit:log:YYYY-MM-DD)
function historyCard() {
  const days = Object.keys(mem ?? {}).filter((k) => k.startsWith('fit:log:')).map((k) => k.slice(8)).filter((d) => d <= TODAY).sort().reverse();
  const rows = days.filter((d) => { const l = logOf(d); return l && ((l.meals?.length ?? 0) || l.weight || l.steps || l.extraKcal); }).slice(0, 60);
  if (!rows.length) return `<div class="card f-hist"><p class="label">History · by date</p><p class="fine">Every day you tick meals is saved under its date (e.g. ${fmtD(TODAY, { day: 'numeric', month: 'short', year: 'numeric' })}) and shows up here.</p></div>`;
  return `<div class="card f-hist"><div class="f-loghead"><p class="label">History · by date</p><span class="fine">${rows.length} day${rows.length > 1 ? 's' : ''} logged</span></div><div class="f-tbl"><table><thead><tr><th>Date</th><th>Meals</th><th>Kcal</th><th>Protein</th><th>Weight</th><th>Steps</th><th></th></tr></thead><tbody>
    ${rows.map((d) => { const l = logOf(d)!, f = eatenOn(d), ok = onTarget(d);
      return `<tr class="f-hrow${d === dietDate ? ' sel' : ''}" data-act="dd" data-d="${d}" tabindex="0"><td>${fmtD(d, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</td><td>${l.meals?.length ?? 0}/${meals.length}</td><td>${f ? n0(f.kcal) : '—'}</td><td>${f ? n0(f.p) + ' g' : '—'}</td><td>${l.weight ? wv(l.weight) : '—'}</td><td>${stepsOn(d) != null ? n0(stepsOn(d)!) : '—'}</td><td>${ok ? '<span class="ok">✓</span>' : ok === false ? '<span class="off">·</span>' : ''}</td></tr>`; }).join('')}
  </tbody></table></div><p class="fine">Tap a day to open it. Older days: use the date picker above. Export backup keeps everything, date by date.</p></div>`;
}
function renderDiet(root: HTMLElement) {
  const D = dietDate, day = (ensureWeek(), dayPlan(D)), { t, sample, adjusted } = dietTargets(D), canLog = D <= TODAY;
  const chosen = meals.map((s) => s.options.find((o) => o.id === day[s.id]) ?? s.options[0]);
  const tot = F.sumMacros(chosen), tags = new Map<string, number>();
  chosen.forEach((o) => (o.tags ?? []).forEach((x) => tags.set(x, (tags.get(x) ?? 0) + 1)));
  const sun = PR.prefs().weekStart === 'sun', first = F.addDays(D, -((F.weekdayIdx(D) + (sun ? 1 : 0)) % 7)), wk = Array.from({ length: 7 }, (_, i) => F.addDays(first, i)); // Settings → Week starts
  const label = D === TODAY ? 'Today' : D < TODAY ? 'Logged day' : 'Upcoming';
  root.innerHTML = `
  <div class="f-dayhead"><div><p class="label">Pure veg · dairy · Indian · ${label}</p><h2>${fmtD(D, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</h2></div>
    <div class="f-row"><button class="f-nav" data-act="dweek" data-d="-7" aria-label="Previous week">‹</button><input type="date" class="f-date" data-act="dpick" value="${D}"><button class="f-nav" data-act="dweek" data-d="7" aria-label="Next week">›</button>${D !== TODAY ? '<button class="btn ghost sm" data-act="dd" data-d="' + TODAY + '">Today</button>' : ''}</div></div>
  <div class="f-wd" role="tablist" aria-label="Days of this week">${wk.map((k, i) => `<button role="tab" aria-selected="${k === D}" data-act="dd" data-d="${k}" class="${k > TODAY ? 'fut' : ''}${logOf(k)?.meals?.length ? ' has' : ''}">${WD[F.weekdayIdx(k)]}<small>${fmtD(k, { day: 'numeric', month: 'short' })}</small>${k === TODAY ? '<i></i>' : ''}</button>`).join('')}</div>
  <div class="f-row f-dayact"><button class="btn ghost sm" data-act="build-day">✦ Build this day</button><button class="btn ghost sm" data-act="build-week">Rebuild weekly plan</button></div>
  <div class="card f-totals">
    <div class="f-loghead"><p class="label">${sample ? 'Sample targets — your own appear once your goal is set' : D === TODAY ? `Today’s targets${adjusted ? ' · rebalanced' : ''}` : D < TODAY ? 'Targets that day' : 'Planned targets'}</p><span class="fine">${n0(tot.kcal)} / ${n0(t.kcal)} kcal</span></div>
    <div class="f-bars">${bar('Calories', tot.kcal, t.kcal, '')}${bar('Protein', tot.p, t.p)}${bar('Carbs', tot.c, t.c)}${bar('Fat', tot.f, t.f)}${bar('Fibre', tot.fib, t.fib, 'g', true)}</div>
    ${tot.p < t.p * 0.95 ? `<p class="fine">Short ${n0(t.p - tot.p)} g protein — add a glass of milk (8 g), 100 g hung curd (10 g) or 50 g paneer (9 g).</p>` : ''}
  </div>
  ${canLog ? checklistCard(D) + calcCard(D, true) : `<p class="fine f-center">This day is ahead — plan it now; ticks open on the day.</p>`}
  <div class="f-slots">${meals.map((s) => slotCard(s, day, canLog)).join('')}</div>
  ${historyCard()}
  <div class="f-two">
    <div class="card f-micro"><p class="label">Vitamins & minerals · ${fmtD(D, { weekday: 'short', day: 'numeric', month: 'short' })}</p><ul>${micros.map((m) => { const c = tags.get(m.tag) ?? 0;
      return `<li class="${c >= 2 ? 'ok' : c === 1 ? 'mid' : 'low'}"><span class="dot"></span><div><b>${m.name}</b> <em>${c ? `${c} source${c > 1 ? 's' : ''}` : 'not covered'}</em><p>${esc(c ? m.note : m.food + '. ' + m.note)}</p></div></li>`; }).join('')}</ul></div>
    <div class="card f-supp"><p class="label">Supplements</p>
      <ul>
        <li><b>Whey protein</b><span>Post-workout, already in the plan. Food first; whey just fills the gap.</span></li>
        <li><b>Creatine monohydrate</b><span>3–5 g daily, any time, no loading needed. Drink enough water.</span></li>
        <li><b>B12 · Vitamin D · Omega-3 (algae)</b><span>Only if a blood test shows you’re low — common for vegetarians. Ask a doctor.</span></li>
      </ul>
      <p class="fine">Everything you tick feeds the calorie calculator and the 7-day rebalancing.</p></div>
  </div>${NOTE}`;
}

// ---------------- BODY ----------------
const FIELDS = BODY, MAIN4: ScanKey[] = ['weight', 'fatPct', 'smm', 'fatMass'];
function renderBody(root: HTMLElement) {
  const all = scans().map((x) => (x.fatMass == null && x.fatPct ? { ...x, fatMass: F.fatMassOf(x) } : x)), last = all.at(-1);
  const form = `<details class="card f-add" ${all.length ? '' : 'open'}><summary><span class="label">Add a scan</span><span>Upload your report, or type the numbers</span></summary>
    ${scanUpload}
    <form data-form="scan" class="f-grid4" data-w="${last?.weight ?? ''}" data-h2="${((b) => (b ? b.weight / b.bmi! : ''))(all.filter((x) => x.bmi).at(-1))}">
      <label class="f-in"><input type="date" name="date" value="${TODAY}" max="${TODAY}" required><span>date</span></label>
      ${FIELDS.map(([k, l, u]) => `<label class="f-in"${MAIN.includes(k) ? '' : ' data-more hidden'}><input type="number" inputmode="decimal" step="0.01" min="0" name="${k}" ${k === 'weight' ? 'required' : ''} placeholder="—"><span>${l.toLowerCase()}${u ? ' ' + u : ''}</span></label>`).join('')}
      <button type="button" class="btn ghost sm" data-scan-more>+ More numbers</button>
      <button class="btn primary" data-act="add-scan">Save scan</button>
    </form></details>`;
  const data = `<div class="card f-data"><div><p class="label">Backups &amp; security</p><p class="fine">Export / import, fingerprint, recovery key, passcode and lock now live in Settings.</p></div>
    <button type="button" class="btn ghost sm" data-open-settings>⚙ Open settings</button></div>`;
  if (!last) return (root.innerHTML = locked('Body reports', 'Scan history, trends and progress since your first measurement.', false) + form + data);
  const dAgo = F.diffDays(last.date, TODAY), cols = FIELDS.filter(([k]) => all.some((x) => x[k] != null)); // only what his reports really have
  const kgPerBmi = ((b) => (b ? b.weight / b.bmi! : 0))(all.filter((x) => x.bmi).at(-1)), tw = goal()?.targetWeight; // weight and BMI: closer to his goal (or the healthy range) = progress
  const aimKg: [number, number] | undefined = tw ? [tw, tw] : kgPerBmi ? [HEALTHY_BMI[0] * kgPerBmi, HEALTHY_BMI[1] * kgPerBmi] : undefined, aimBmi: [number, number] = tw && kgPerBmi ? [tw / kgPerBmi, tw / kgPerBmi] : HEALTHY_BMI;
  const judge = (k: ScanKey, a: number, b: number) => trendOf(k, a, b, k === 'weight' ? aimKg : k === 'bmi' ? aimBmi : undefined);
  root.innerHTML = `
  <div class="f-dayhead"><div><p class="label">Latest scan · ${fmtD(last.date, { day: 'numeric', month: 'long', year: 'numeric' })}${dAgo > 14 ? ` · ${dAgo} days ago — time for a new one` : ''}</p><h2>Body, <em>measured.</em></h2></div></div>
  <div class="f-stats">${FIELDS.filter(([k]) => last[k] != null).map(([k, l, u]) => { const val = (x: Scan) => x[k] as number | undefined; const a = val(all.find((x) => x[k] != null)!), b = val(last)!; const d = a != null ? b - a : 0; const had = all.find((x) => x[k] != null)!; const good = a != null ? judge(k, a, b) : '';
    const kg = u === 'kg', cv = (x: number) => (kg ? PR.wOut(x) : x), uu = kg ? PR.wUnit() : u, f1 = k === 'whr' ? (v: number) => v.toFixed(2) : n1;
    return `<div class="f-stat"><p class="label">${l}</p><b>${f1(cv(b))}<small>${uu}</small></b>${d ? `<span class="${good}">${d > 0 ? '↑' : '↓'} ${f1(Math.abs(cv(d)))} since ${fmtD(had.date, { month: 'short', year: '2-digit' })}</span>` : '<span>&nbsp;</span>'}</div>`; }).join('')}</div>
  <div class="f-sparks">
    ${FIELDS.filter(([k]) => last[k] != null || MAIN4.includes(k)).map(([k, l, u]) => { const kg = u === 'kg', back = kg ? 1 / PR.wOut(1) : 1, pts = all.filter((x) => x[k] != null).map((x) => ({ x: x.date, y: u === 'kg' ? PR.wOut(x[k]!) : x[k]! })); return pts.length && (pts.length > 1 || MAIN4.includes(k)) ? `<div class="card">${spark(pts, [], u === 'kg' ? WU() : u === '%' || !u ? u : ' ' + u, l, (a, b) => judge(k, a * back, b * back), k === 'whr' ? (v) => v.toFixed(2) : n1)}</div>` : ''; }).join('')}
  </div>
  <div class="card f-hist"><p class="label">History</p><div class="f-tbl"><table><thead><tr><th>Date</th>${cols.map(([, l, u]) => `<th>${l}${u ? ' ' + (u === 'kg' ? PR.wUnit() : u) : ''}</th>`).join('')}<th></th></tr></thead><tbody>
    ${[...all].reverse().map((x) => `<tr><td>${fmtD(x.date, { day: 'numeric', month: 'short', year: '2-digit' })}</td>${cols.map(([k, , u]) => `<td>${x[k] == null ? '—' : u === 'kg' ? wv(x[k]!) : k === 'whr' ? x[k] : n1(x[k]!)}</td>`).join('')}<td><button class="f-x" data-act="del-scan" data-d="${x.date}" aria-label="Delete scan ${x.date}">×</button></td></tr>`).join('')}
  </tbody></table></div></div>
  ${form}${data}`;
}

// ---------------- events ----------------
const roots = { today: $('[data-fit="today"]'), plan: $('[data-fit="plan"]'), diet: $('[data-fit="diet"]'), body: $('[data-fit="body"]') };
// Bucket list (/bucket/) lives in the SAME encrypted vault (key "fit:bucket"): the page shows this lock while
// locked, and gets a tiny get/set bridge through the 'ascent:vault' event once unlocked (null when locked again).
const bucketRoot = $('[data-fit="bucket"]');
const vaultApi = {
  get: <T,>(k: string, d: T) => load<T>(k, d), set: (k: string, v: unknown) => set(k, v), lock: () => lockNow(),
  // encrypt / decrypt big things (bucket memory photos) with the same data key — they live in IndexedDB
  seal: async (text: string): Promise<{ iv: string; ct: string } | { plain: string }> => (dk ? V.sealData(dk, text) : { plain: text }),
  open: async (d: { iv: string; ct: string } | { plain: string }) => ('plain' in d ? d.plain : dk ? V.openData(dk, d) : Promise.reject(new Error('locked'))),
  // laptop ↔ phone sync (src/scripts/sync.ts): read every key, and write many at once (one save + one redraw)
  dump: (): Record<string, unknown> => ({ ...(mem ?? {}) }),
  apply: (changes: Record<string, unknown>) => {
    if (!mem) return;
    for (const [k, v] of Object.entries(changes)) { if (v === undefined) delete mem[k]; else mem[k] = v; }
    persist(); render(); dispatchEvent(new Event('ascent:vault-synced'));
  },
};
let vaultOpen: boolean | null = null;
function announceVault() {
  const open = !!mem && !pendingCode && !publishJson && !needNewPass && !settingUp && !offerFinger;
  if (open === vaultOpen) return;
  vaultOpen = open; (window as unknown as { __ascentVault?: unknown }).__ascentVault = open ? vaultApi : null;
  if (open) { try { if (!localStorage.getItem('ascent:owner')) { localStorage.setItem('ascent:owner', '1'); dispatchEvent(new Event('ascent:owner')); } } catch { /* private mode */ } }
  dispatchEvent(new CustomEvent('ascent:vault', { detail: open ? vaultApi : null }));
}

// Settings drawer (Base layout) — Gym data + security are rendered into it while this page is open
function settingsHtml(gate = '') {
  if (gate) return gate; // locked / setup / recovery key / fingerprint offer — handled right inside Settings
  const lockRow = lockOff() ? '' : `<div class="sd-lockrow"><span>🔓 Unlocked · encrypted on this device</span><button type="button" class="btn ghost sm" data-act="lock">Lock now</button></div>`;
  return lockRow + `<div class="card f-data sd-gym"><div><p class="label">Your data</p><p class="fine">Lives only in this browser. Export a backup now and then — and import it on your other devices.</p></div>
    <div class="f-row"><button class="btn ghost sm" data-act="export">Export backup</button><label class="btn ghost sm f-file">Import<input type="file" data-act="import" hidden></label></div></div>
    ${securityCard()}`;
}
function renderSettings(gate = '') { const r = document.querySelector('[data-sd-gym]') as HTMLElement | null; if (r) r.innerHTML = settingsHtml(gate); }
function render() {
  const gate = !mem ? lockCard() : pendingCode ? codeCard(pendingCode) : publishJson ? publishCard(publishJson) : needNewPass ? newPassCard() : settingUp ? setupCard() : offerFinger ? fingerCard() : '';
  if (!mem) ensureTick();
  renderSettings(gate);
  if (bucketRoot) bucketRoot.innerHTML = gate;
  announceVault();
  if (gate) { Object.values(roots).forEach((r) => r && (r.innerHTML = gate)); restoreScan(); return eyes(); }
  const keep = document.activeElement as HTMLInputElement | null, name = keep?.name, form = keep?.closest('form')?.dataset.form;
  if (roots.today) renderToday(roots.today);
  if (roots.plan) renderPlan(roots.plan);
  if (roots.diet) renderDiet(roots.diet);
  const strip = roots.diet?.querySelector('.f-wd') as HTMLElement | null, sel = strip?.querySelector('[aria-selected="true"]') as HTMLElement | null;
  if (strip && sel) strip.scrollLeft = sel.offsetLeft - (strip.clientWidth - sel.offsetWidth) / 2 - strip.offsetLeft;
  if (roots.body) renderBody(roots.body);
  Object.values(roots).forEach((r) => r?.insertAdjacentHTML('afterbegin', lockBar() + alertCard()));
  eyes(); restoreScan();
  if (name && form) { const el = document.querySelector(`form[data-form="${form}"] [name="${name}"]`) as HTMLInputElement | null; if (el && el.type !== 'checkbox') { el.focus(); try { const v = el.value; el.value = ''; el.value = v; } catch {} } }
}
// 👁 show / hide button on every password field (added after each render)
const EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
function eyes() {
  document.querySelectorAll<HTMLInputElement>('[data-fit] input[type="password"]').forEach((inp) => {
    if (inp.parentElement?.classList.contains('f-pw')) return;
    const wrap = document.createElement('span'); wrap.className = 'f-pw';
    inp.replaceWith(wrap); wrap.append(inp);
    wrap.insertAdjacentHTML('beforeend', `<button type="button" class="f-eye" data-act="eye" aria-label="Show passcode" aria-pressed="false" tabindex="-1">${EYE}</button>`);
  });
}
function toggleEye(btn: HTMLElement) {
  const inp = btn.parentElement?.querySelector('input'); if (!inp) return;
  const show = inp.type === 'password';
  inp.type = show ? 'text' : 'password';
  btn.innerHTML = show ? EYE_OFF : EYE; btn.setAttribute('aria-pressed', String(show)); btn.setAttribute('aria-label', show ? 'Hide passcode' : 'Show passcode');
  inp.focus(); const n = inp.value.length; try { inp.setSelectionRange(n, n); } catch {}
}
const goTab = (t: string) => (document.querySelector(`[data-tab="${t}"]`) as HTMLElement | null)?.click();

function exportData() {
  if (!mem) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'ascent-fit', v: 1, exported: TODAY, data: mem }, null, 2)], { type: 'application/json' }));
  a.download = `ascent-fit-${TODAY}.json`; a.click(); URL.revokeObjectURL(a.href);
}
async function readBackup(file: File): Promise<Record<string, unknown>> {
  const j = JSON.parse(await file.text()), data = j?.data ?? j;
  const out: Record<string, unknown> = {};
  Object.keys(data).filter((k) => k.startsWith('fit:') && k !== VAULT).forEach((k) => (out[k] = data[k]));
  if (!Object.keys(out).length) throw new Error('no fit data');
  return out;
}
async function importData(file: File) {
  if (!mem) return;
  try {
    const data = await readBackup(file);
    if (!confirm(`Import ${Object.keys(data).length} items? Matching items will be replaced.`)) return;
    Object.assign(mem, data); persist(); render();
  } catch { alert('That file doesn’t look like an Ascent fitness backup.'); }
}

// ---------------- lock ----------------
let lockMsg = '', screen: 'unlock' | 'recover' = 'unlock';
// ---- guard: escalating lockout that survives refresh + a log of wrong attempts on THIS device ----
type Attempt = { t: string; how: string; dev: string };
type Guard = { fails: number; until: number; last?: string; log: Attempt[]; sealed?: boolean };
const guard = (): Guard => { try { return { fails: 0, until: 0, log: [], ...JSON.parse(localStorage.getItem(GUARD) || '{}') }; } catch { return { fails: 0, until: 0, log: [] }; } };
const saveGuard = (g: Guard) => localStorage.setItem(GUARD, JSON.stringify(g));
const PAUSES = [30]; // seconds: a short pause after 5 wrong tries in a row
// 10 wrong tries in a row → the lock SEALS on this device for 24 hours: no passcode box at all, just the sealed lock (survives refresh)
const SEAL_AT = 10, SEAL_MS = 24 * 3600 * 1000;
const sealed = () => { const g = guard(); return !!g.sealed && g.until > Date.now(); };
const waitLeft = () => Math.max(0, Math.ceil((guard().until - Date.now()) / 1000));
const fmtWait = (sec: number) => (sec < 60 ? `${sec}s` : sec < 3600 ? `${Math.floor(sec / 60)}m ${String(sec % 60).padStart(2, '0')}s` : `${Math.floor(sec / 3600)}h ${String(Math.floor((sec % 3600) / 60)).padStart(2, '0')}m`);
const osTag = () => { const u = navigator.userAgent; return /Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iPhone/iPad' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : /Linux/.test(u) ? 'Linux' : 'unknown device'; };
const deviceTag = () => `${browserTag()} on ${osTag()}`;
let attemptAlert: Attempt[] = [], tick: number | undefined;
function succeeded() {
  const g = guard(), since = g.last;
  attemptAlert = g.log.filter((e) => !since || e.t > since);
  saveGuard({ ...g, fails: 0, until: 0, sealed: false, last: new Date().toISOString() });
}
const fmtAttempt = (e: Attempt) => `${new Date(e.t).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })} · ${esc(e.how)} · ${esc(e.dev)}`;
function ensureTick() {
  if (tick || waitLeft() === 0) return;
  tick = window.setInterval(() => {
    if (mem || waitLeft() === 0) { clearInterval(tick); tick = undefined; lockMsg = ''; return render(); }
    if (sealed()) { document.querySelectorAll('.f-sealtime b').forEach((b) => (b.textContent = fmtWait(waitLeft()))); return; } // just the clock — don't replay the stamp
    render();
  }, 1000);
}
let pendingCode = '', needNewPass = false, settingUp = false, offerFinger = false, fpAvail = false, secMsg = '';
// owner key (public/owner.json): lets a NEW device tell the owner from a visitor
let owner: OwnerKey | null | undefined = undefined, ownerSetup = false, publishJson = '';
fetch(`/owner.json?t=${Date.now()}`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => (owner = j?.hash ? j : null)).catch(() => (owner = null)).finally(() => render());
const MIN_OWNER = 10;
const ghNew = (json: string) => `https://github.com/${repo.owner}/${repo.name}/new/${repo.branch}?filename=public/owner.json&value=${encodeURIComponent(json)}`;
const ghEdit = () => `https://github.com/${repo.owner}/${repo.name}/edit/${repo.branch}/public/owner.json`;
V.fingerprintAvailable().then((ok) => { fpAvail = ok; render(); });
const deviceName = () => { const u = navigator.userAgent; return /iPhone|iPad/.test(u) ? 'iPhone / iPad' : /Android/.test(u) ? 'Android phone' : /Mac/.test(u) ? 'Mac (Touch ID)' : /Windows/.test(u) ? 'Windows Hello' : 'This device'; };
const errMsg = (e: unknown) => { const n = (e as Error)?.name, m = (e as Error)?.message;
  return m === 'no-prf' ? 'This browser can’t use fingerprint for encryption yet — use your passcode. (Latest Chrome or Safari usually can.)'
    : n === 'NotAllowedError' || m === 'cancelled' ? 'Fingerprint was cancelled or timed out.' : n === 'InvalidStateError' ? 'This device is already added.'
    : n === 'NotSupportedError' ? 'This phone’s passkey provider can’t do fingerprint encryption. Update Chrome and use Google Password Manager for passkeys.'
    : `Fingerprint didn’t work here — use your passcode. (${n || 'Error'}: ${String(m || '').slice(0, 120)} · ${browserTag()})`; };
// shown in errors so problems on a specific phone can be diagnosed
const browserTag = () => { const u = navigator.userAgent, c = u.match(/(?:Chrome|CriOS)\/(\d+)/)?.[1], sam = /SamsungBrowser\/(\d+)/.exec(u)?.[1], mi = /MiuiBrowser|XiaoMi/.test(u), ff = /Firefox\/(\d+)/.exec(u)?.[1], sf = !c && /Version\/(\d+).*Safari/.exec(u)?.[1];
  return sam ? `Samsung Internet ${sam}` : mi ? 'Mi Browser' : ff ? `Firefox ${ff}` : sf ? `Safari ${sf}` : c ? `Chrome ${c}` : 'unknown browser'; };
const passFields = (a = 'p1', b = 'p2') => `<div class="f-pass">
  <label class="f-in"><input type="password" name="${a}" minlength="6" required autocomplete="new-password" placeholder="••••••"><span>passcode · ${owner === null ? '10' : '6'}+ characters</span></label>
  <label class="f-in"><input type="password" name="${b}" minlength="6" required autocomplete="new-password" placeholder="••••••"><span>repeat passcode</span></label></div>`;
const msg = () => { const w = waitLeft(); const m = w ? `Too many wrong tries — try again in ${fmtWait(w)}.` : lockMsg; return m ? `<p class="f-err" role="alert">${esc(m)}</p>` : ''; };


// SEALED: 10 wrong tries → a wax-sealed, chained 3D lock for 24 h on this device. No passcode box until it opens.
function sealedCard() {
  const w = waitLeft();
  return `<div class="card f-lock f-vault f-sealed" role="alert">
    <div class="f-seal3d" aria-hidden="true"><span class="fs-chain a"></span><span class="fs-chain b"></span><span class="fs-wax"><img src="/brand/emblem-512.webp" alt="" width="64" height="64" /></span></div>
    <p class="label">Sealed · too many wrong tries</p><h2>This lock is <em>sealed.</em></h2>
    <p class="lead">Someone tried the wrong passcode 10 times on this device, so the lock has sealed itself. It can’t be opened from here for 24 hours.</p>
    <p class="f-sealtime">Opens again in <b>${fmtWait(w)}</b></p>
    <p class="fine">Just visiting? The <button type="button" class="f-link" data-act="go-steps">Steps</button> tab is public.</p></div>`;
}
function ownerGate() {
  if (sealed()) { ensureTick(); return sealedCard(); }
  const wait = waitLeft();
  return `<form class="card f-lock f-vault" data-form="owner" autocomplete="off">
    <span class="f-lk" aria-hidden="true">🔒</span><p class="label">Private · owner only</p><h2>Locked.</h2>
    <p class="lead">This space belongs to Aryan — private, encrypted on this device. Enter the passcode to open it.</p>
    <div class="f-pass one"><label class="f-in"><input type="password" name="p" required autocomplete="current-password" placeholder="••••••••••" ${wait ? 'disabled' : ''}><span>passcode</span></label>
      <button class="btn primary" type="submit" ${wait ? 'disabled' : ''}>${wait ? `Wait ${fmtWait(wait)}` : 'Unlock'}</button></div>
    ${msg()}<p class="fine">Just visiting? The <button type="button" class="f-link" data-act="go-steps">Steps</button> tab is public.</p></form>`;
}
function privateCard() {
  return `<div class="card f-lock f-vault"><span class="f-lk" aria-hidden="true">🔒</span><p class="label">Private · owner only</p><h2>Private.</h2>
    <p class="lead">Body data, goals and diet logs are private to the owner.</p>
    <p class="fine">Owner? <button type="button" class="f-link" data-act="owner-setup">Set up the private space</button></p></div>`;
}
function publishCard(json: string) {
  const update = !!owner;
  return `<div class="card f-lock f-vault"><span class="f-lk" aria-hidden="true">🌐</span><p class="label">One-time step</p><h2>${update ? 'Update' : 'Publish'} your <em>owner key.</em></h2>
    <p class="lead">Then every new device asks only for your passcode — and visitors can’t set one. It’s a one-way check value: it can’t be turned back into your passcode, and your data never leaves this device.</p>
    <ol class="f-steps">
      <li>Tap <b>Open GitHub</b>${update ? ', select everything in the file and paste (Copy first)' : ' — the file is already filled in'}.</li>
      <li>Press <b>Commit changes</b>. It’s live in about a minute.</li></ol>
    <div class="f-row"><a class="btn primary" href="${update ? ghEdit() : ghNew(json)}" target="_blank" rel="noopener">Open GitHub ↗</a><button type="button" class="btn ghost sm" data-act="copy-owner">Copy key</button><button type="button" class="btn ghost sm" data-act="owner-done">Done</button></div>
    <p class="fine">Skipped it? Body → Security → “Publish owner key” any time.</p></div>`;
}

function alertCard() {
  if (!attemptAlert.length) return '';
  const n = attemptAlert.length, shown = attemptAlert.slice(-8).reverse();
  return `<div class="card f-alert" role="alert"><p class="label">⚠ Security</p><h3>${n} wrong attempt${n > 1 ? 's' : ''} since your last unlock</h3>
    <ul>${shown.map((e) => `<li>${fmtAttempt(e)}</li>`).join('')}${n > 8 ? `<li>+ ${n - 8} more</li>` : ''}</ul>
    <p class="fine">Wasn’t you? Change your passcode (Body → Security) and keep this device screen-locked. Recorded on this device only — no location.</p>
    <div class="f-row"><button type="button" class="btn ghost sm" data-act="alert-ok">Got it</button></div></div>`;
}
function setupCard() {
  return `<form class="card f-lock f-vault" data-form="setup" autocomplete="off">
    <span class="f-lk" aria-hidden="true">🔐</span><p class="label">Private space</p><h2>${owner ? 'Turn the lock <em>back on.</em>' : 'Set a <em>passcode.</em>'}</h2>
    <p class="lead">Body scans, goals and daily logs are encrypted on this device (AES-256). Without the passcode, fingerprint or recovery key, nobody can open them — not even with developer tools.</p>
    ${passFields()}
    ${mem ? '' : '<label class="f-in f-backup"><input type="file" name="backup"><span>start from a backup file (optional)</span></label>'}
    ${msg()}
    <div class="f-row"><button class="btn primary" type="submit">Create & unlock</button>${settingUp ? '<button type="button" class="btn ghost" data-act="cancel-setup">Cancel</button>' : ''}</div>
    <p class="fine">${owner ? 'Use the same passcode as your other devices.' : 'One passcode for all your devices. Next you’ll get a one-time recovery key.'}${mem ? '' : ' <button type="button" class="f-link" data-act="no-lock">Use without a lock</button>'}</p></form>`;
}
function lockCard() {
  const v = vault();
  if (!v) {
    if (owner === undefined) return `<div class="card f-lock f-vault"><span class="f-lk" aria-hidden="true">🔒</span><p class="label">Private</p><h2>Checking…</h2></div>`;
    if (owner) return ownerGate();
    return ownerSetup ? setupCard() : privateCard();
  }
  if (sealed()) { ensureTick(); return sealedCard(); }
  const wait = waitLeft();
  const keys = v.v === 2 ? v.keys ?? [] : [];
  if (screen === 'recover') return `<form class="card f-lock f-vault" data-form="recover" autocomplete="off">
    <span class="f-lk" aria-hidden="true">🔑</span><p class="label">Recovery</p><h2>Use your <em>recovery key.</em></h2>
    <p class="lead">The 32-character key you saved when you set up the lock. Dashes and capitals don’t matter.</p>
    <div class="f-pass one"><label class="f-in"><input type="text" name="code" required autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-…" class="f-codein" ${wait ? 'disabled' : ''}><span>recovery key</span></label>
      <button class="btn primary" type="submit" ${wait ? 'disabled' : ''}>${wait ? `Wait ${fmtWait(wait)}` : 'Unlock'}</button></div>
    ${msg()}<p class="fine"><button type="button" class="f-link" data-act="screen-unlock">← Back to passcode</button></p></form>`;
  return `<form class="card f-lock f-vault" data-form="unlock" autocomplete="off">
    <span class="f-lk" aria-hidden="true">🔒</span><p class="label">Private</p><h2>Locked.</h2>
    <p class="lead">${keys.length && fpAvail ? 'Use your fingerprint, or enter your passcode.' : 'Enter your passcode to open it.'}</p>
    ${keys.length && fpAvail ? `<button type="button" class="btn primary f-finger" data-act="finger" ${wait ? 'disabled' : ''}><span aria-hidden="true">👆</span> Unlock with fingerprint</button><p class="f-or"><span>or passcode</span></p>` : ''}
    <div class="f-pass one"><label class="f-in"><input type="password" name="p" required autocomplete="current-password" placeholder="••••••" ${wait ? 'disabled' : ''}><span>passcode</span></label>
      <button class="btn ${keys.length && fpAvail ? 'ghost' : 'primary'}" type="submit" ${wait ? 'disabled' : ''}>${wait ? `Wait ${fmtWait(wait)}` : 'Unlock'}</button></div>
    ${msg()}
    <p class="fine">Forgot it? ${v.v === 2 && v.rec ? '<button type="button" class="f-link" data-act="screen-recover">Use recovery key</button> · ' : ''}<button type="button" class="f-link" data-act="reset-vault">Erase & start over</button></p></form>`;
}
function codeCard(code: string) {
  return `<form class="card f-lock f-vault" data-form="code">
    <span class="f-lk" aria-hidden="true">🔑</span><p class="label">Recovery key · shown once</p><h2>Save this <em>somewhere safe.</em></h2>
    <p class="lead">If you ever forget your passcode, this key opens your data. Nobody else can reset it for you — not even this website.</p>
    <div class="f-code" aria-label="Recovery key">${code.split('-').map((g) => `<span>${g}</span>`).join('')}</div>
    <div class="f-row"><button type="button" class="btn ghost sm" data-act="copy-code">Copy</button><button type="button" class="btn ghost sm" data-act="dl-code">Download .txt</button></div>
    <label class="f-ack"><input type="checkbox" name="ack"> I’ve saved it (notes app, password manager or on paper)</label>
    <div class="f-row"><button class="btn primary" type="submit" disabled data-ack-btn>Continue</button></div>
    <p class="fine">A screenshot is fine — just keep it private. You can make a new key any time from Body → Security.</p></form>`;
}
function newPassCard() {
  return `<form class="card f-lock f-vault" data-form="newpass" autocomplete="off">
    <span class="f-lk" aria-hidden="true">✦</span><p class="label">Unlocked with recovery key</p><h2>Set a <em>new passcode.</em></h2>
    <p class="lead">Your data is safe. Pick a new passcode — you’ll also get a fresh recovery key.</p>${passFields()}${msg()}
    <div class="f-row"><button class="btn primary" type="submit">Save passcode</button></div></form>`;
}
function fingerCard() {
  return `<div class="card f-lock f-vault"><span class="f-lk" aria-hidden="true">👆</span><p class="label">One more thing</p><h2>Unlock with your <em>fingerprint?</em></h2>
    <p class="lead">Skip typing the passcode in front of people. Your fingerprint never leaves this device — it only unlocks a key stored in its secure chip.</p>${secMsg ? `<p class="f-err" role="alert">${esc(secMsg)}</p>` : ''}
    <div class="f-row"><button class="btn primary" data-act="add-finger">Set up ${esc(deviceName())}</button><button class="btn ghost" data-act="skip-finger">Not now</button></div></div>`;
}
function securityCard() {
  if (lockOff()) return `<div class="card f-sec"><p class="label">Security</p><h3>Lock is <em>off</em> on this device.</h3>
    <p class="fine">Anyone using this browser can see your body data. Turn it on to encrypt everything with a passcode${fpAvail ? ' and fingerprint' : ''}.</p>
    <div class="f-row" style="margin-top:14px"><button class="btn primary sm" data-act="turn-on">Turn on lock</button></div></div>`;
  const v = v2(), keys = v?.keys ?? [];
  return `<div class="card f-sec"><p class="label">Security</p>
    ${secMsg ? `<p class="f-err" role="alert">${esc(secMsg)}</p>` : ''}
    <div class="f-secrow"><div><b>Fingerprint / Touch ID</b><p>${keys.length ? keys.map((k) => `${esc(k.label)} · added ${fmtD(k.added)} <button class="f-x" data-act="del-finger" data-id="${esc(k.id)}" aria-label="Remove ${esc(k.label)}">×</button>`).join('<br>') : fpAvail ? 'Not set up on this device.' : 'Not available in this browser.'}</p></div>
      ${fpAvail ? `<button class="btn ghost sm" data-act="add-finger">${keys.length ? 'Add another device' : 'Set up'}</button>` : ''}</div>
    <details class="f-secrow f-chg"><summary><b>Other devices</b><span>${owner ? 'Owner key published ✓' : 'Owner key not published'}</span></summary>
      <p class="fine">${owner ? 'New devices ask only for your passcode. Re-publish after changing it.' : 'Publish it so new devices ask for your passcode — and visitors can’t set one.'} Needs a 10+ character passcode.</p>
      <form data-form="publish" class="f-grid4" autocomplete="off"><label class="f-in"><input type="password" name="cur" required autocomplete="current-password"><span>passcode</span></label>
      <button class="btn ghost sm" type="submit">${owner ? 'Re-publish' : 'Publish owner key'}</button><p class="f-err" role="alert"></p></form></details>
    ${(() => { const g = guard(), recent = g.log.filter((e) => Date.now() - Date.parse(e.t) < 30 * 864e5);
      return `<details class="f-secrow f-chg"><summary><b>Unlock activity</b><span>${recent.length ? `${recent.length} wrong attempt${recent.length > 1 ? 's' : ''} · 30 days` : 'No wrong attempts · 30 days'}</span></summary>
      <p class="fine">Last unlock on this device: ${g.last ? new Date(g.last).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—'}. Wrong tries: 5 → 30s pause, 10 → the lock seals on that device for 24 hours (survives refresh).</p>
      ${g.log.length ? `<ul class="f-log-list">${g.log.slice(-15).reverse().map((e) => `<li>${fmtAttempt(e)}</li>`).join('')}</ul><button type="button" class="f-link" data-act="clear-log">Clear log</button>` : ''}</details>`; })()}
    <div class="f-secrow"><div><b>Recovery key</b><p>${v?.rec ? 'Saved at setup. Lost it? Make a new one — the old one stops working.' : 'None yet.'}</p></div><button class="btn ghost sm" data-act="new-code">New key</button></div>
    <details class="f-secrow f-chg"><summary><b>Passcode</b><span>Change</span></summary><form data-form="pass" class="f-grid4" autocomplete="off">
      <label class="f-in"><input type="password" name="cur" required autocomplete="current-password"><span>current</span></label>
      <label class="f-in"><input type="password" name="n1" minlength="6" required autocomplete="new-password"><span>new · 6+</span></label>
      <label class="f-in"><input type="password" name="n2" minlength="6" required autocomplete="new-password"><span>repeat new</span></label>
      <button class="btn primary sm" type="submit">Change</button><p class="f-err" role="alert"></p></form></details>
    <details class="f-secrow f-chg"><summary><b>Lock</b><span>On · auto-locks after 5 min away</span></summary><form data-form="lockoff" class="f-grid4" autocomplete="off">
      <label class="f-in"><input type="password" name="cur" required autocomplete="current-password"><span>passcode to confirm</span></label>
      <button class="btn ghost sm" type="submit">Turn off lock</button><p class="f-err" role="alert"></p></form></details></div>`;
}
const lockBar = () => lockOff()
  ? `<div class="f-lockbar"><span>Lock is off on this device</span><button type="button" class="f-link" data-act="turn-on">Turn on</button></div>`
  : `<div class="f-lockbar">${owner === null ? '<button type="button" class="f-link f-pub" data-act="go-publish">⚠ Publish owner key</button>' : ''}<span>🔓 Unlocked · encrypted on this device</span><button type="button" class="f-link" data-act="lock">Lock</button></div>`;

function lockNow() { if (lockOff()) return; mem = null; dk = null; editingGoal = false; lockMsg = ''; secMsg = ''; screen = 'unlock'; pendingCode = ''; needNewPass = false; offerFinger = false; render(); }
function failed(how = 'passcode') {
  const g = guard(); g.fails++;
  g.log = [...g.log, { t: new Date().toISOString(), how, dev: deviceTag() }].slice(-50);
  if (g.fails >= SEAL_AT) { g.until = Date.now() + SEAL_MS; g.sealed = true; }
  else if (g.fails % 5 === 0) g.until = Date.now() + PAUSES[0] * 1000;
  saveGuard(g);
  const left = SEAL_AT - g.fails;
  lockMsg = g.sealed || g.fails % 5 === 0 ? '' : `That didn’t match${left <= 3 ? ` — ${left} more wrong ${left === 1 ? 'try' : 'tries'} and this lock seals for 24 hours` : ''}.`;
  render(); (document.querySelector('.panel:not([hidden]) form[data-form] input:not([type=file])') as HTMLInputElement | null)?.focus();
}
const busy = (form: HTMLFormElement | null, label: string) => { const b = form?.querySelector('button[type=submit]') as HTMLButtonElement | null; if (b) { b.disabled = true; b.textContent = label; } };
async function opened(key: Uint8Array) {
  const v = v2()!; dk = key; mem = JSON.parse(await V.openData(key, v.data)); succeeded(); lockMsg = ''; render();
}
async function newVault(pass: string, data: Record<string, unknown>) {
  const key = V.newDataKey(), code = V.newRecoveryCode();
  saveVault({ v: 2, data: await V.sealData(key, JSON.stringify(data)), pass: await V.makeSecretSlot(pass, key), rec: await V.makeRecoverySlot(code, key), keys: [] });
  dk = key; mem = data; pendingCode = code;
}
async function unlock(form: HTMLFormElement) {
  if (waitLeft() > 0) return;
  const v = vault(); if (!v) return;
  const p = String(new FormData(form).get('p') || ''); busy(form, 'Unlocking…');
  try {
    if (v.v === 1) { const data = JSON.parse(await V.openV1(p, v)); await newVault(p, data); succeeded(); lockMsg = ''; return render(); } // upgrade old vault
    await opened(await V.openSecretSlot(p, v.pass));
  } catch { failed(); }
}
async function unlockFinger() {
  const v = v2(); if (!v?.keys?.length || waitLeft() > 0) return;
  try { await opened(await V.openFingerprint(v.keys)); } catch (e) { lockMsg = errMsg(e); render(); }
}
async function ownerUnlock(form: HTMLFormElement) {
  if (waitLeft() > 0 || !owner) return;
  const p = String(new FormData(form).get('p') || ''); busy(form, 'Checking…');
  if (!(await V.checkOwnerKey(p, owner))) return failed('passcode · new device');
  succeeded(); lockMsg = '';
  await newVault(p, {}); // first time on this device: fresh encrypted space (import a backup from Body)
  pendingCode = ''; offerFinger = fpAvail; // same passcode everywhere -> go straight to fingerprint
  render();
}
async function recover(form: HTMLFormElement) {
  if (waitLeft() > 0) return;
  const v = v2(); if (!v?.rec) return;
  busy(form, 'Checking…');
  try { await V.openRecoverySlot(String(new FormData(form).get('code') || ''), v.rec).then(async (key) => { needNewPass = true; screen = 'unlock'; await opened(key); }); }
  catch { failed('recovery key'); }
}
async function setNewPass(form: HTMLFormElement) {
  const f = new FormData(form), p1 = String(f.get('p1') || ''), p2 = String(f.get('p2') || '');
  if (p1.length < 6 || p1 !== p2) { lockMsg = p1.length < 6 ? 'Use at least 6 characters.' : 'The two passcodes don’t match.'; return render(); }
  const v = v2()!, key = dk!, code = V.newRecoveryCode();
  saveVault({ ...v, pass: await V.makeSecretSlot(p1, key), rec: await V.makeRecoverySlot(code, key) });
  needNewPass = false; lockMsg = ''; pendingCode = code; render();
}
async function setup(form: HTMLFormElement) {
  const f = new FormData(form), p1 = String(f.get('p1') || ''), p2 = String(f.get('p2') || '');
  if (p1 !== p2) { lockMsg = 'The two passcodes don’t match.'; return render(); }
  if (owner) { busy(form, 'Checking…'); if (!(await V.checkOwnerKey(p1, owner))) { lockMsg = 'Use the same passcode as your other devices.'; return render(); } }
  else if (p1.length < MIN_OWNER) { lockMsg = `Use at least ${MIN_OWNER} characters — mix words and numbers.`; return render(); }
  else publishJson = JSON.stringify(await V.makeOwnerKey(p1));
  let data: Record<string, unknown> = { ...(mem ?? {}) };
  plainKeys().forEach((k) => { try { data[k] = JSON.parse(localStorage.getItem(k)!); } catch {} });
  const file = (form.elements.namedItem('backup') as HTMLInputElement | null)?.files?.[0];
  if (file) { try { data = { ...data, ...(await readBackup(file)) }; } catch { lockMsg = 'That backup file couldn’t be read.'; return render(); } }
  busy(form, 'Encrypting…');
  await newVault(p1, data);
  plainKeys().forEach((k) => localStorage.removeItem(k)); localStorage.removeItem(PLAIN); // no plaintext left behind
  settingUp = false; ownerSetup = false; lockMsg = ''; render();
}
async function changePass(form: HTMLFormElement) {
  const f = new FormData(form), v = v2(), out = form.querySelector('.f-err') as HTMLElement;
  const cur = String(f.get('cur') || ''), p1 = String(f.get('n1') || ''), p2 = String(f.get('n2') || '');
  try { await V.openSecretSlot(cur, v!.pass); } catch { out.textContent = 'Current passcode is wrong.'; return; }
  if (p1.length < 6 || p1 !== p2) { out.textContent = p1.length < 6 ? 'Use at least 6 characters.' : 'New passcodes don’t match.'; return; }
  saveVault({ ...v2()!, pass: await V.makeSecretSlot(p1, dk!) });
  if (p1.length >= MIN_OWNER) { publishJson = JSON.stringify(await V.makeOwnerKey(p1)); secMsg = 'Passcode changed ✓ — update the owner key so new devices use it. Your other devices keep their old passcode until you change it there.'; }
  else secMsg = `Passcode changed ✓ — it’s under ${MIN_OWNER} characters, so the owner key wasn’t updated.`;
  render();
}
async function publishOwner(form: HTMLFormElement) {
  const out = form.querySelector('.f-err') as HTMLElement, p = String(new FormData(form).get('cur') || '');
  try { await V.openSecretSlot(p, v2()!.pass); } catch { out.textContent = 'Passcode is wrong.'; return; }
  if (p.length < MIN_OWNER) { out.textContent = `Your passcode is under ${MIN_OWNER} characters. Change it to a longer one first (Passcode → Change).`; return; }
  publishJson = JSON.stringify(await V.makeOwnerKey(p)); render();
}
async function turnOff(form: HTMLFormElement) {
  const out = form.querySelector('.f-err') as HTMLElement, v = v2();
  try { await V.openSecretSlot(String(new FormData(form).get('cur') || ''), v!.pass); } catch { out.textContent = 'Passcode is wrong.'; return; }
  if (!confirm('Turn off the lock? Your data will be stored on this device without encryption, and anyone using this browser can see it.')) return;
  await chain; localStorage.setItem(PLAIN, JSON.stringify(mem)); localStorage.removeItem(VAULT); dk = null; secMsg = ''; render();
}
async function addFinger() {
  secMsg = '';
  try {
    const slot = await V.addFingerprint(dk!, deviceName());
    const v = v2()!; saveVault({ ...v, keys: [...(v.keys ?? []), slot] }); offerFinger = false; secMsg = 'Fingerprint added ✓ — use it next time you unlock.';
  } catch (e) { secMsg = errMsg(e); }
  render();
}
// auto-lock after N minutes in the background — Settings → Privacy → Auto-lock (default 5, 0 = never)
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  const min = PR.prefs().autolock;
  if (document.hidden) hiddenAt = Date.now();
  else if (mem && min > 0 && hiddenAt && Date.now() - hiddenAt > min * 60_000) lockNow();
});
// targets / units / clock changed in Settings -> redraw
addEventListener('ascent:prefs', () => { if (mem) render(); });
document.addEventListener('keydown', (e) => {
  const el = e.target as HTMLElement;
  if (e.key === 'Enter' && el.classList.contains('f-hrow')) { e.preventDefault(); el.click(); return; }
  if (e.key === 'Enter' && el.closest('.f-other') && el.hasAttribute('data-food')) { e.preventDefault(); const top = el.closest('.f-other')!.querySelector('[data-sugg] [data-act=food-pick]') as HTMLElement | null; if (el.getAttribute('name') === 'food' && top) top.click(); else (el.closest('.f-other')!.querySelector('[data-act=food-add]') as HTMLElement).click(); }
});
document.addEventListener('submit', (e) => {
  const form = e.target as HTMLFormElement; if (!form.closest('[data-fit]')) return;
  e.preventDefault();
  const t = form.dataset.form;
  if (t === 'unlock') unlock(form);
  else if (t === 'setup') setup(form);
  else if (t === 'recover') recover(form);
  else if (t === 'newpass') setNewPass(form);
  else if (t === 'pass') changePass(form);
  else if (t === 'lockoff') turnOff(form);
  else if (t === 'owner') ownerUnlock(form);
  else if (t === 'publish') publishOwner(form);
  else if (t === 'code') { pendingCode = ''; offerFinger = fpAvail && !(v2()?.keys?.length); render(); }
  else if (t === 'weigh') { const x = num(new FormData(form).get('weight')), w = x && PR.wIn(x); if (w && w > 20 && w < 250) saveLog(TODAY, { weight: Math.round(w * 100) / 100 }); }
});

document.addEventListener('click', (e) => {
  const el = (e.target as HTMLElement).closest('[data-act]') as HTMLElement | null; if (!el || !el.closest('[data-fit]')) return;
  const a = el.dataset.act;
  if (a === 'day') { view = F.addDays(view, +el.dataset.d!); if (view > TODAY) view = TODAY; render(); }
  else if (a === 'go-body') goTab('body');
  else if (a === 'go-plan') goTab('plan');
  else if (a === 'go-today') goTab('today');
  else if (a === 'go-diet') { dietDate = TODAY; goTab('diet'); }
  else if (a === 'edit-goal') { editingGoal = true; render(); }
  else if (a === 'cancel-goal') { editingGoal = false; render(); }
  else if (a === 'suggest') {
    e.preventDefault(); const form = el.closest('form') as HTMLFormElement, cur = readGoal(form), s = full().at(-1)!;
    const sg = F.suggestGoal(s, cur.type, cur.start, cur.days);
    (['targetWeight', 'targetFatPct', 'targetSmm', 'cardioMin', 'cardioGrade'] as const).forEach((k) => ((form.elements.namedItem(k) as HTMLInputElement).value = String(sg[k])));
    checkGoal(roots.plan!);
  } else if (a === 'save-goal') {
    e.preventDefault(); const g = readGoal(el.closest('form') as HTMLFormElement);
    if (F.validateGoal(g, full().at(-1)!).some((i) => i.level === 'error')) return;
    editingGoal = false; set(K.week, undefined); put(K.goal, g);
  } else if (a === 'add-scan') {
    e.preventDefault(); const form = el.closest('form') as HTMLFormElement; if (!form.reportValidity()) return;
    const f = new FormData(form), s: Scan = { date: String(f.get('date')), weight: 0, fatPct: 0, smm: 0 };
    FIELDS.forEach(([k]) => { const v = num(f.get(k)); if (v != null) (s as Record<string, unknown>)[k] = v; });
    if (!s.fatPct) { if (s.fatMass && s.weight) s.fatPct = Math.round((s.fatMass / s.weight) * 1000) / 10; else delete (s as Partial<Scan>).fatPct; } if (!s.smm) delete (s as Partial<Scan>).smm;
    clearScan(); put(K.scans, [...scans().filter((x) => x.date !== s.date), s]);
  } else if (a === 'del-scan') { if (confirm(`Delete the scan from ${el.dataset.d}?`)) put(K.scans, scans().filter((x) => x.date !== el.dataset.d)); }
  else if (a === 'export') exportData();
  else if (a === 'eye') toggleEye(el);
  else if (a === 'go-steps') goTab('steps');
  else if (a === 'go-publish') {
    goTab('body');
    const d = [...document.querySelectorAll<HTMLDetailsElement>('[data-fit="body"] details.f-secrow')].find((x) => x.querySelector('form[data-form="publish"]'));
    if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'center' }); (d.querySelector('input') as HTMLInputElement | null)?.focus({ preventScroll: true }); }
  }
  else if (a === 'owner-setup') { ownerSetup = true; lockMsg = ''; render(); }
  else if (a === 'copy-owner') { navigator.clipboard?.writeText(publishJson).then(() => (el.textContent = 'Copied ✓')); }
  else if (a === 'owner-done') { publishJson = ''; render(); }
  else if (a === 'alert-ok') { attemptAlert = []; render(); }
  else if (a === 'clear-log') { if (confirm('Clear the unlock activity log on this device?')) { saveGuard({ ...guard(), log: [] }); render(); } }
  else if (a === 'lock') lockNow();
  else if (a === 'finger') unlockFinger();
  else if (a === 'screen-recover') { screen = 'recover'; lockMsg = ''; render(); }
  else if (a === 'screen-unlock') { screen = 'unlock'; lockMsg = ''; render(); }
  else if (a === 'copy-code') { navigator.clipboard?.writeText(pendingCode).then(() => (el.textContent = 'Copied ✓')); }
  else if (a === 'dl-code') {
    const b = document.createElement('a');
    b.href = URL.createObjectURL(new Blob([`Ascent — private fitness recovery key\nCreated ${TODAY} for ${location.host}\n\n${pendingCode}\n\nUse it on the Gym page lock screen → "Use recovery key". Keep it private.\n`], { type: 'text/plain' }));
    b.download = 'ascent-recovery-key.txt'; b.click(); URL.revokeObjectURL(b.href);
  }
  else if (a === 'add-finger') addFinger();
  else if (a === 'skip-finger') { offerFinger = false; render(); }
  else if (a === 'del-finger') { if (confirm('Remove this fingerprint device? You can add it again later.')) { const v = v2()!; saveVault({ ...v, keys: (v.keys ?? []).filter((k: KeySlot) => k.id !== el.dataset.id) }); secMsg = ''; render(); } }
  else if (a === 'new-code') { if (confirm('Make a new recovery key? The old one will stop working.')) { const code = V.newRecoveryCode(); V.makeRecoverySlot(code, dk!).then((rec) => { saveVault({ ...v2()!, rec }); pendingCode = code; render(); }); } }
  else if (a === 'turn-on') { settingUp = true; lockMsg = ''; render(); }
  else if (a === 'cancel-setup') { settingUp = false; lockMsg = ''; render(); }
  else if (a === 'no-lock') {
    if (confirm('Use without a lock? Your body data will be stored on this device without encryption. You can turn the lock on later.')) {
      const data: Record<string, unknown> = {}; plainKeys().forEach((k) => { try { data[k] = JSON.parse(localStorage.getItem(k)!); } catch {} });
      localStorage.setItem(PLAIN, JSON.stringify(data)); plainKeys().forEach((k) => localStorage.removeItem(k)); mem = data; render();
    }
  }
  else if (a === 'reset-vault') {
    if (confirm('Erase ALL private fitness data on this device and start over? This cannot be undone.') && confirm('Really erase? Make sure you have a backup file.')) { localStorage.removeItem(VAULT); plainKeys().forEach((k) => localStorage.removeItem(k)); lockMsg = ''; screen = 'unlock'; render(); }
  }
  else if (a === 'dd') { dietDate = el.dataset.d!; otherOpen = ''; render(); if (el.classList.contains('f-hrow')) document.querySelector('[data-fit="diet"]')?.scrollIntoView({ behavior: 'smooth' }); }
  else if (a === 'dweek') { dietDate = F.addDays(dietDate, +el.dataset.d!); otherOpen = ''; render(); }
  else if (a === 'tick') tickMeal(dietDate, el.dataset.slot!, !refOf(dietDate, el.dataset.slot!));
  else if (a === 'other-open') { otherOpen = el.dataset.slot!; foodMsg = ''; render(); (document.querySelector('.f-other [name=food]') as HTMLInputElement | null)?.focus(); }
  else if (a === 'other-done') { otherOpen = ''; foodMsg = ''; newFood = null; render(); }
  else if (a === 'food-pick') {
    const box = el.closest('.f-other') as HTMLElement, f = getFood(el.dataset.id!); if (!f) return;
    const inp = box.querySelector('[name=food]') as HTMLInputElement; inp.value = f.name; foodPreview(box);
    (box.querySelector('[name=qty]') as HTMLInputElement).select();
  }
  else if (a === 'food-new') { const box = el.closest('.f-other') as HTMLElement; newFood = { slot: box.dataset.slot!, name: (box.querySelector('[name=food]') as HTMLInputElement).value.trim() }; render(); (document.querySelector('[data-newfood] [name=nf-kcal]') as HTMLInputElement | null)?.focus(); }
  else if (a === 'nf-cancel') { newFood = null; render(); }
  else if (a === 'nf-save') {
    const box = el.closest('[data-newfood]') as HTMLElement, v = (k: string) => (box.querySelector(`[name=${k}]`) as HTMLInputElement).value.trim();
    const name = v('nf-name'), kcal = num(v('nf-kcal'));
    if (!name || kcal == null) { (box.querySelector(kcal == null ? '[name=nf-kcal]' : '[name=nf-name]') as HTMLInputElement).focus(); return; }
    const f: Food = { id: `c-${Date.now().toString(36)}`, name, unit: v('nf-unit') || 'serving', kcal, p: num(v('nf-p')) ?? 0, c: num(v('nf-c')) ?? 0, f: num(v('nf-f')) ?? 0, fib: num(v('nf-fib')) ?? 0, mine: true, ...(num(v('nf-g')) ? { g: num(v('nf-g')) } : {}) };
    const slot = newFood!.slot, qty = num((el.closest('.f-other')?.querySelector('[name=qty]') as HTMLInputElement | null)?.value) || 1;
    set('fit:foods', [...myFoods(), f]); newFood = null;
    setOther(dietDate, slot, [...otherOf(dietDate, slot), { id: f.id, q: qty }]);
  }
  else if (a === 'other-clear') { setOther(dietDate, el.dataset.slot!, []); otherOpen = ''; }
  else if (a === 'food-del') { const its = [...otherOf(dietDate, el.dataset.slot!)]; its.splice(+el.dataset.n!, 1); setOther(dietDate, el.dataset.slot!, its); }
  else if (a === 'food-add') {
    const box = el.closest('.f-other') as HTMLElement, q = (box.querySelector('[name=food]') as HTMLInputElement).value;
    const food = findFood(q), qty = num((box.querySelector('[name=qty]') as HTMLInputElement).value);
    if (!food) { if (!q.trim()) { foodMsg = 'Type a food first.'; return render(); } newFood = { slot: el.dataset.slot!, name: q.trim() }; foodMsg = ''; render(); (document.querySelector('[data-newfood] [name=nf-kcal]') as HTMLInputElement | null)?.focus(); return; }
    if (!qty || qty <= 0) { foodMsg = 'Enter a quantity.'; return render(); }
    foodMsg = ''; setOther(dietDate, el.dataset.slot!, [...otherOf(dietDate, el.dataset.slot!), { id: food.id, q: qty, ...((box.querySelector('[name=unit]') as HTMLSelectElement).value === 'g' ? { u: 'g' as const } : {}) }]);
    (document.querySelector('.f-other [name=food]') as HTMLInputElement | null)?.focus();
  }
  else if (a === 'build-day') { ensureWeek(); setDayPlan(dietDate, F.buildDay(meals, dietTargets(dietDate).t, Date.now() % 2147483646, dayPlan(dietDate))); }
  else if (a === 'build-week') { put(K.week, undefined); }
  else if (a === 'set-add') { const l = logOf(view), id = el.dataset.id!, x = EX.get(id)!, cur = l?.lift?.[id] ?? [], want = recOf(view).mode === 'light' ? Math.min(2, +x.sets || 3) : +x.sets || 3;
    openEx.add(id); saveLog(view, { lift: { ...(l?.lift ?? {}), [id]: [...cur, ...Array(Math.max(want, cur.length) + 1 - cur.length).fill({})] } }); }
  else if (a === 'rest') restTimer(+el.dataset.s!);
  else if (a === 'coach-apply') { const c = coachAdj(); set('fit:coach', { kcal: Math.max(-300, Math.min(300, c.kcal + +el.dataset.k!)), steps: Math.min(3000, c.steps + +el.dataset.s!) }); put('fit:coachSeen', el.dataset.w); }
  else if (a === 'coach-ok') put('fit:coachSeen', el.dataset.w);
  else if (a === 'coach-reset') put('fit:coach', undefined);
});
document.addEventListener('change', (e) => {
  const el = e.target as HTMLInputElement; if (!el.closest('[data-fit]')) return;
  if (el.hasAttribute?.('data-food')) { const box = el.closest('.f-other') as HTMLElement | null; if (box) foodPreview(box); return; }
  if (el.name === 'ack') { const b = el.closest('form')?.querySelector('[data-ack-btn]') as HTMLButtonElement | null; if (b) b.disabled = !el.checked; return; }
  if (el.dataset.act === 'import' && el.files?.[0]) return void importData(el.files[0]);
  if (el.dataset.act === 'pick' && el.value) { view = el.value > TODAY ? TODAY : el.value; return render(); }
  if (el.dataset.act === 'swap') { ensureWeek(); return setDayPlan(dietDate, { ...dayPlan(dietDate), [el.dataset.slot!]: el.value }); }
  if (el.dataset.act === 'dpick' && el.value) { dietDate = el.value; otherOpen = ''; return render(); }
  const form = el.closest('form') as HTMLFormElement | null;
  if (form?.dataset.form === 'log') {
    if (el.name === 'meal') return tickMeal(view, el.dataset.slot!, el.checked);
    const v = num(el.value);
    return saveLog(view, { [el.name]: el.name === 'weight' && v != null ? PR.wIn(v) : v } as Partial<DayLog>);
  }
  if (form?.dataset.form === 'goal') checkGoal(roots.plan!);
  if (form?.dataset.form === 'lift') {
    if (el.dataset.act === 'lift-day') return saveLog(view, { liftDay: el.value === WKEYS[F.weekdayIdx(view)] ? undefined : el.value });
    if (el.name === 'sore') return saveLog(view, { sore: num(el.value) });
    if (el.name.includes('|')) return saveSet(view, el.name, el.value);
  }
});
document.addEventListener('toggle', (e) => { const d = e.target as HTMLElement; if (d.matches?.('.f-ex')) { const id = d.dataset.ex!; (d as HTMLDetailsElement).open ? openEx.add(id) : openEx.delete(id); } }, true);
document.addEventListener('input', (e) => { const el = e.target as HTMLElement; const box = el.closest('.f-other') as HTMLElement | null; if (box && el.hasAttribute('data-food')) return foodPreview(box); if (el.closest('form[data-form="goal"]')) checkGoal(roots.plan!); });

render();
