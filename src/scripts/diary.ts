// DIARY — a journal entry opens as ONE old parchment sheet (Rahasya's paper), not a new web page.
// Any link to /journal/YYYY-MM-DD/ is caught; the entry page is fetched and the day is written on a single sheet.
// No scrolling (the ink shrinks to fit), no buttons to other days. ✕, Esc or a click outside closes it.
// The normal entry page still works for direct visits, new tabs and search engines.
import '../styles/diary.css';

const ENTRY = /^\/journal\/\d{4}-\d{2}-\d{2}\/?$/;
const cache = new Map<string, Promise<Entry | null>>();
type Entry = { url: string; date: string; title: string; tags: string[]; dsa: string; stats: [string, string][]; body: string };

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function load(url: string) {
  if (!cache.has(url)) cache.set(url, fetch(url).then((r) => (r.ok ? r.text() : Promise.reject())).then((html) => {
    const d = new DOMParser().parseFromString(html, 'text/html'), a = d.querySelector('article.entry');
    if (!a) return null;
    const prose = a.querySelector('.prose') as HTMLElement;
    // first line "Mood 4/5 · Energy 4/5 · Sleep 4h · Steps 8,000 · Goals 6/12" → stickers
    let stats: [string, string][] = [];
    const first = prose?.querySelector('p');
    if (first && /Mood|Sleep|Steps|Goals/.test(first.textContent || '')) {
      stats = (first.textContent || '').split('·').map((x) => x.trim()).map((x) => { const m = x.match(/^(\D+?)\s+(.+)$/); return m ? [m[1].trim(), m[2].trim()] as [string, string] : null; }).filter(Boolean) as [string, string][];
      first.remove();
    }
    const pills = [...a.querySelectorAll('.meta .pill')];
    return {
      url,
      date: a.querySelector('.kicker')?.textContent?.trim() || '',
      title: a.querySelector('h1')?.textContent?.trim() || '',
      tags: pills.filter((p) => !p.classList.contains('dsa')).map((p) => p.textContent!.trim()),
      dsa: pills.find((p) => p.classList.contains('dsa'))?.textContent?.replace(/[^\d]/g, '') || '',
      stats, body: prose?.innerHTML || '',
    };
  }).catch(() => null));
  return cache.get(url)!;
}

// a score like "4/5" becomes ink dots, "9/12" a fraction in the ledger
const statHTML = ([k, v]: [string, string]) => {
  const m = v.match(/^(\d+)\/(\d+)$/);
  if (m && +m[2] <= 5) return `<li><b>${esc(k)}</b><span class="dots" aria-label="${esc(v)}">${'●'.repeat(+m[1])}<i>${'○'.repeat(+m[2] - +m[1])}</i></span></li>`;
  const hrs = v.match(/^(\d+(?:\.\d+)?)\s*h$/i); // "7h" → "7 hr" (a lone h reads oddly in the old italic)
  return `<li><b>${esc(k)}</b><span>${esc(hrs ? hrs[1] + ' hr' : v)}</span></li>`;
};

let dlg: HTMLDialogElement | null = null, pushed = false;

function shell() {
  if (dlg) return dlg;
  if (!document.querySelector('link[data-diary-font]')) {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.diaryFont = '';
    l.href = 'https://fonts.googleapis.com/css2?family=IM+Fell+English:ital@0;1&family=IM+Fell+English+SC&display=swap'; document.head.append(l);
  }
  dlg = document.createElement('dialog');
  dlg.className = 'diary'; dlg.setAttribute('aria-label', 'Journal entry');
  dlg.innerHTML = `<div class="dy-room">
      <div class="dy-glow" aria-hidden="true"></div>
      <div class="dy-stage" data-dy-stage>
        <div class="dy-shadow" aria-hidden="true"></div>
        <article class="dy-sheet" data-dy-sheet tabindex="-1"></article>
        <div class="dy-light" aria-hidden="true"></div>
      </div>
      <button type="button" class="dy-x" data-dy-close aria-label="Close">✕</button>
    </div>`;
  document.body.append(dlg);
  dlg.addEventListener('click', (e) => { const t = e.target as HTMLElement; if (t === dlg || t.classList.contains('dy-room')) close(); });
  dlg.querySelector('[data-dy-close]')!.addEventListener('click', close);
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  addEventListener('resize', () => { if (dlg?.open) fit(); });
  // 3D: the sheet tilts a little toward the mouse and a candle highlight slides across the paper
  const stage = dlg.querySelector('[data-dy-stage]') as HTMLElement;
  dlg.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || document.documentElement.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
    stage.style.setProperty('--ry', (x * 9).toFixed(2) + 'deg'); stage.style.setProperty('--rx', (4 - y * 6).toFixed(2) + 'deg');
    stage.style.setProperty('--lx', (50 + x * 70).toFixed(1) + '%'); stage.style.setProperty('--ly', (40 + y * 60).toFixed(1) + '%');
  });
  dlg.addEventListener('pointerleave', () => { ['--rx', '--ry', '--lx', '--ly'].forEach((k) => stage.style.removeProperty(k)); });
  return dlg;
}

// shrink the ink until the whole day fits on the one sheet: no scrolling, ever
function fit() {
  const sh = dlg!.querySelector('[data-dy-sheet]') as HTMLElement;
  const body = sh.querySelector('.dy-body') as HTMLElement;
  // too much ink spills into an extra column on the right, or pushes the sheet taller
  const over = () => sh.scrollHeight > sh.clientHeight + 1 || body.scrollWidth > body.clientWidth + 1;
  let lo = 7, hi = 19;
  for (let i = 0; i < 9; i++) { const mid = (lo + hi) / 2; sh.style.setProperty('--fs', mid + 'px'); if (over()) hi = mid; else lo = mid; }
  sh.style.setProperty('--fs', lo + 'px');
}

function paint(e: Entry) {
  const sh = shell().querySelector('[data-dy-sheet]') as HTMLElement;
  const [wd, ...rest] = e.date.split(',');
  const roman = (n: number) => [['x', 10], ['ix', 9], ['v', 5], ['iv', 4], ['i', 1]].reduce((s, [r, v]) => { while (n >= (v as number)) { s += r; n -= v as number; } return s; }, '');
  const day = +(rest.join(',').match(/\d+/)?.[0] || 0);
  sh.innerHTML = `<header class="dy-head">
      <p class="dy-run"><span>Ascent</span><span>· ${esc(wd || '')} ·</span><span>Folio ${roman(Math.min(day, 39)) || '—'}</span></p>
      <p class="dy-date">${esc(rest.join(',').trim())}</p>
      <h2 class="dy-title">${esc(e.title)}</h2>
      ${e.tags.length ? `<p class="dy-tags">${e.tags.map((t) => esc(t.replace(/-/g, ' '))).join(' <i>✦</i> ')}</p>` : ''}
      ${e.stats.length ? `<ul class="dy-ledger">${e.stats.map(statHTML).join('')}</ul>` : ''}
      ${e.dsa ? `<p class="dy-seal" aria-label="${esc(e.dsa)} solved"><b>${esc(e.dsa)}</b><small>solved</small></p>` : ''}
    </header>
    <div class="dy-body">${e.body}</div>
    <footer class="dy-end">~ fin ~</footer>`;
}

async function open(url: string, fallback: () => void) {
  const e = await load(url);
  if (!e) return fallback();
  const d = shell(); paint(e);
  const sh = d.querySelector('[data-dy-sheet]') as HTMLElement;
  sh.classList.remove('unfurl'); void sh.offsetWidth;
  if (!d.open) d.showModal();
  document.documentElement.classList.add('dy-lock');
  fit(); document.fonts?.ready.then(() => d.open && fit());
  sh.classList.add('unfurl');
  if (!pushed) { history.pushState({ diary: url }, '', url); pushed = true; } else history.replaceState({ diary: url }, '', url);
  sh.focus({ preventScroll: true });
}

let home = location.pathname + location.search + location.hash;
function close() {
  if (!dlg?.open) return;
  dlg.close(); document.documentElement.classList.remove('dy-lock');
  if (pushed) { pushed = false; history.replaceState(null, '', home); }
}
addEventListener('popstate', () => { if (dlg?.open) { pushed = false; dlg.close(); document.documentElement.classList.remove('dy-lock'); } });

document.addEventListener('click', (ev) => {
  if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
  const a = (ev.target as HTMLElement).closest?.('a[href]') as HTMLAnchorElement | null;
  if (!a || a.target || a.closest('.diary')) return;
  const u = new URL(a.href, location.href);
  if (u.origin !== location.origin || !ENTRY.test(u.pathname) || ENTRY.test(location.pathname)) return;
  ev.preventDefault();
  home = location.pathname + location.search + location.hash;
  open(u.pathname.endsWith('/') ? u.pathname : u.pathname + '/', () => { location.href = a.href; });
});
// warm the cache when a finger or mouse gets close
document.addEventListener('pointerover', (ev) => {
  const a = (ev.target as HTMLElement).closest?.('a[href]') as HTMLAnchorElement | null;
  if (a && ENTRY.test(new URL(a.href, location.href).pathname)) load(new URL(a.href).pathname);
}, { passive: true });
