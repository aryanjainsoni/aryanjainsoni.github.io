// DIARY — a journal entry opens as an open diary on the desk (not a new web page).
// Any link to /journal/YYYY-MM-DD/ is caught; the entry page is fetched and its text is laid out
// on two paper pages (one page on phones). ← / → turn the page, Esc or the ✕ closes.
// The normal entry page still works for direct visits, new tabs and search engines.
import '../styles/diary.css';

const ENTRY = /^\/journal\/\d{4}-\d{2}-\d{2}\/?$/;
const cache = new Map<string, Promise<Entry | null>>();
type Entry = { url: string; date: string; title: string; tags: string[]; dsa: string; stats: [string, string][]; body: string; older?: string; newer?: string };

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
    const pager = [...a.querySelectorAll('.pager a')] as HTMLAnchorElement[];
    return {
      url,
      date: a.querySelector('.kicker')?.textContent?.trim() || '',
      title: a.querySelector('h1')?.textContent?.trim() || '',
      tags: pills.filter((p) => !p.classList.contains('dsa')).map((p) => p.textContent!.trim()),
      dsa: pills.find((p) => p.classList.contains('dsa'))?.textContent?.replace(/[^\d]/g, '') || '',
      stats, body: prose?.innerHTML || '',
      older: pager.find((x) => /Older/.test(x.textContent || ''))?.getAttribute('href') || undefined,
      newer: pager.find((x) => /Newer/.test(x.textContent || ''))?.getAttribute('href') || undefined,
    };
  }).catch(() => null));
  return cache.get(url)!;
}

// a score like "4/5" becomes ink dots
const statHTML = ([k, v]: [string, string]) => {
  const m = v.match(/^(\d+)\/(\d+)$/);
  if (m && +m[2] <= 5) return `<li><b>${esc(k)}</b><span class="dots" aria-label="${esc(v)}">${'●'.repeat(+m[1])}<i>${'●'.repeat(+m[2] - +m[1])}</i></span></li>`;
  if (m) { const p = Math.round((+m[1] / +m[2]) * 100); return `<li><b>${esc(k)}</b><span class="ring" style="--p:${p}" aria-label="${esc(v)}">${esc(v)}</span></li>`; }
  return `<li><b>${esc(k)}</b><span>${esc(v)}</span></li>`;
};

let dlg: HTMLDialogElement | null = null, cur: Entry | null = null, pushed = false;

function shell() {
  if (dlg) return dlg;
  if (!document.querySelector('link[data-diary-font]')) {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.diaryFont = '';
    l.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&display=swap'; document.head.append(l);
  }
  dlg = document.createElement('dialog');
  dlg.className = 'diary'; dlg.setAttribute('aria-label', 'Journal entry');
  dlg.innerHTML = `<div class="dy-desk">
      <div class="dy-book" data-dy-book>
        <div class="dy-cover" aria-hidden="true"><span>Ascent</span><small>journal</small></div>
        <div class="dy-spread" data-dy-spread tabindex="-1"></div>
      </div>
      <div class="dy-bar">
        <button type="button" class="dy-nav" data-dy-go="older" aria-label="Older entry">←</button>
        <a class="dy-open" data-dy-full href="#">Open as page ↗</a>
        <button type="button" class="dy-nav" data-dy-go="newer" aria-label="Newer entry">→</button>
      </div>
      <button type="button" class="dy-x" data-dy-close aria-label="Close the diary">✕</button>
    </div>`;
  document.body.append(dlg);
  dlg.addEventListener('click', (e) => { if (e.target === dlg || (e.target as HTMLElement).classList.contains('dy-desk')) close(); });
  dlg.querySelector('[data-dy-close]')!.addEventListener('click', close);
  dlg.querySelectorAll<HTMLElement>('[data-dy-go]').forEach((b) => b.addEventListener('click', () => turn(b.dataset.dyGo as 'older' | 'newer')));
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') turn('older'); if (e.key === 'ArrowRight') turn('newer'); });
  // swipe to turn on phones
  let sx = 0, sy = 0;
  dlg.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  dlg.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) turn(dx > 0 ? 'older' : 'newer'); }, { passive: true });
  return dlg;
}

function paint(e: Entry) {
  cur = e;
  const d = shell(), sp = d.querySelector('[data-dy-spread]') as HTMLElement;
  const [wd, ...rest] = e.date.split(',');
  sp.innerHTML = `<div class="dy-page dy-l">
      <div class="dy-tape">${e.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
      <p class="dy-stamp"><b>${esc(wd || '')}</b>${esc(rest.join(',').trim())}</p>
      <h2 class="dy-title">${esc(e.title)}</h2>
      ${e.dsa ? `<p class="dy-seal"><b>${esc(e.dsa)}</b>solved</p>` : ''}
      ${e.stats.length ? `<ul class="dy-stats">${e.stats.map(statHTML).join('')}</ul>` : ''}
      <div class="dy-body">${e.body}</div>
    </div>`;
  (d.querySelector('[data-dy-full]') as HTMLAnchorElement).href = e.url;
  d.querySelectorAll<HTMLButtonElement>('[data-dy-go]').forEach((b) => { b.disabled = !e[b.dataset.dyGo as 'older' | 'newer']; });
  sp.scrollTop = 0;
  if (e.older) load(e.older); if (e.newer) load(e.newer); // ready before the page turns
}

async function open(url: string, fallback: () => void) {
  const e = await load(url);
  if (!e) return fallback();
  const d = shell(); paint(e);
  const book = d.querySelector('[data-dy-book]')!;
  book.classList.remove('opening'); void (book as HTMLElement).offsetWidth; book.classList.add('opening');
  if (!d.open) d.showModal();
  document.documentElement.classList.add('dy-lock');
  if (!pushed) { history.pushState({ diary: url }, '', url); pushed = true; } else history.replaceState({ diary: url }, '', url);
  (d.querySelector('[data-dy-spread]') as HTMLElement).focus({ preventScroll: true });
}

let busy = false;
async function turn(dir: 'older' | 'newer') {
  if (busy || !cur || !cur[dir]) return;
  busy = true;
  const e = await load(cur[dir]!); if (!e) { busy = false; return; }
  const sp = shell().querySelector('[data-dy-spread]') as HTMLElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
  if (!calm) { sp.classList.add(dir === 'newer' ? 'flip-next' : 'flip-prev'); await new Promise((r) => setTimeout(r, 260)); }
  paint(e); history.replaceState({ diary: e.url }, '', e.url);
  sp.classList.remove('flip-next', 'flip-prev');
  if (!calm) { sp.classList.add(dir === 'newer' ? 'land-next' : 'land-prev'); setTimeout(() => sp.classList.remove('land-next', 'land-prev'), 320); }
  busy = false;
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
